import { getModelCostBlended, isSimulationAllowed } from "@/lib/config";

export type ModelAPIInput = {
  providerId: string;
  modelName: string;
  modeId: string;
  basePrompt: string;
  userTask: string;
  context?: string;
};

export type ModelAPIResult = {
  text: string;
  roughTokens: number;
  optimizedTokens: number;
  savedTokens: number;
  savingsPercent: number;
  simulated: boolean;
  contextCompressed?: boolean;
  compressedContext?: string;
  /** Dollar cost of this request (margin-adjusted) */
  costDollars: number;
  error?: string;
  httpStatus?: number;
};

class ProviderAPIError extends Error {
  public status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const PROVIDER_TIMEOUT_MS = 120_000;
const MAX_OUTPUT_TOKENS = 4096;
const CHARS_PER_TOKEN_ESTIMATE = 4;
const TRUE_MODE_CONTEXT_COMPRESSION_THRESHOLD_TOKENS = 128_000;
const TRUE_MODE_CONTEXT_CHUNK_TOKENS = 24_000;
const TRUE_MODE_COMPRESSED_CONTEXT_TOKENS = 8_000;

export function getApiKeyConfigMap() {
  return {
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    google: Boolean(process.env.GOOGLE_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim())
  };
}

export function isProviderConfigured(providerId: string): boolean {
  return getApiKeyConfigMap()[providerId as keyof ReturnType<typeof getApiKeyConfigMap>] ?? false;
}

function savingsPercentForMode(modeId: string) {
  if (modeId === "true") return 45;
  if (modeId === "research") return 35;
  if (modeId === "fast") return 20;
  return 50;
}

function estimateTokenCount(text: string) {
  return Math.max(0, Math.ceil(text.trim().length / CHARS_PER_TOKEN_ESTIMATE));
}

function estimateMetrics(modeId: string, basePrompt: string, userTask: string, context?: string) {
  const fullText = `${basePrompt}\n${userTask}\n${context || ""}`;
  const roughTokens = Math.max(10, estimateTokenCount(fullText));
  const savingsPercent = savingsPercentForMode(modeId);
  const optimizedTokens = Math.max(1, Math.ceil(roughTokens * (1 - savingsPercent / 100)));
  const savedTokens = roughTokens - optimizedTokens;
  return { roughTokens, optimizedTokens, savedTokens, savingsPercent };
}

export async function callModelAPI(input: ModelAPIInput): Promise<ModelAPIResult> {
  const { providerId, modelName, modeId, basePrompt, userTask, context } = input;

  if (!["openai", "google"].includes(providerId)) {
    throw new Error("Unsupported model provider.");
  }

  const metrics = estimateMetrics(modeId, basePrompt, userTask, context);
  const isConfigured = isProviderConfigured(providerId);

  if (!isConfigured) {
    if (!isSimulationAllowed()) {
      return {
        text: "",
        ...metrics,
        simulated: false,
        costDollars: 0,
        error:
          providerId === "google"
            ? "Google is not configured. Set GOOGLE_API_KEY or GEMINI_API_KEY on the server."
            : "OpenAI is not configured. Set OPENAI_API_KEY on the server."
      };
    }

    return {
      text: getSimulatedResponse(providerId, modeId, userTask),
      ...metrics,
      simulated: true,
      costDollars: getModelCostBlended(modelName, metrics.optimizedTokens)
    };
  }

  try {
    const prepared = await prepareContextForModel(providerId, modelName, modeId, context);
    const res = await callProvider(providerId, modelName, basePrompt, userTask, prepared.context);
    const finalRough = (res.usage?.total_tokens || metrics.roughTokens) + prepared.extraTokens;
    const finalOptimized = Math.max(1, Math.ceil(finalRough * (1 - metrics.savingsPercent / 100)));
    const finalSaved = Math.max(0, finalRough - finalOptimized);
    const costDollars = getModelCostBlended(modelName, finalOptimized);

    return {
      text: res.text,
      roughTokens: finalRough,
      optimizedTokens: finalOptimized,
      savedTokens: finalSaved,
      savingsPercent: metrics.savingsPercent,
      simulated: false,
      contextCompressed: prepared.compressed,
      compressedContext: prepared.compressed ? prepared.context : undefined,
      costDollars
    };
  } catch (error) {
    console.error(`${providerId} API error:`, error);

    const status = error instanceof ProviderAPIError ? error.status : undefined;
    const quotaError = error instanceof Error && /quota/i.test(error.message);

    return {
      text: "",
      ...metrics,
      simulated: false,
      costDollars: 0,
      httpStatus: status,
      error: quotaError
        ? error instanceof Error
          ? error.message
          : "OpenAI quota exceeded. Check your plan and billing details."
        : "Model request failed. Try again or pick a different model."
    };
  }
}

function isReasoningModel(model: string) {
  return model.startsWith("o");
}

async function callProvider(providerId: string, model: string, basePrompt: string, userTask: string, context?: string) {
  if (providerId === "google") {
    return callGoogle(model, basePrompt, userTask, context);
  }

  return callOpenAI(model, basePrompt, userTask, context);
}

async function callOpenAI(model: string, basePrompt: string, userTask: string, context?: string) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OpenAI API key missing");

  const userContent = `${userTask}${context ? `\n\nContext:\n${context}` : ""}`;
  const reasoning = isReasoningModel(model);

  const body: Record<string, unknown> = {
    model,
    messages: reasoning
      ? [{ role: "user", content: `${basePrompt}\n\n${userContent}` }]
      : [
          { role: "system", content: basePrompt },
          { role: "user", content: userContent }
        ]
  };

  if (reasoning) {
    body.max_completion_tokens = MAX_OUTPUT_TOKENS;
  } else {
    body.max_tokens = MAX_OUTPUT_TOKENS;
    body.temperature = 0.7;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`OpenAI HTTP ${response.status}:`, errText.slice(0, 500));

      let message = `OpenAI request failed (${response.status})`;
      if (response.status === 429) {
        try {
          const errJson = JSON.parse(errText) as { error?: { message?: string; type?: string; code?: string } };
          message =
            errJson?.error?.message ||
            (errJson?.error?.code === "insufficient_quota"
              ? "OpenAI quota exceeded. Check your plan and billing details."
              : "OpenAI quota exceeded. Check your plan and billing details.");
        } catch {
          message = "OpenAI quota exceeded. Check your plan and billing details.";
        }
      }

      throw new ProviderAPIError(message, response.status);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;

    if (!text) {
      throw new Error("OpenAI returned an empty response");
    }

    return {
      text,
      usage: data.usage as { total_tokens?: number } | undefined
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callGoogle(model: string, basePrompt: string, userTask: string, context?: string) {
  const apiKey = process.env.GOOGLE_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("Google API key missing");

  const userContent = `${userTask}${context ? `\n\nContext:\n${context}` : ""}`;
  const body = {
    contents: [
      {
        role: "user",
        parts: [{ text: userContent }]
      }
    ],
    systemInstruction: {
      parts: [{ text: basePrompt }]
    },
    generationConfig: {
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      temperature: 0.7
    }
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(body),
        signal: controller.signal
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Google HTTP ${response.status}:`, errText.slice(0, 500));

      let message = `Google request failed (${response.status})`;
      try {
        const errJson = JSON.parse(errText) as { error?: { message?: string } };
        message = errJson?.error?.message || message;
      } catch {
        if (response.status === 429) {
          message = "Google quota exceeded. Check your Gemini API plan and billing details.";
        }
      }

      throw new ProviderAPIError(message, response.status);
    }

    const data = await response.json();
    const parts = data.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts.map((part: { text?: string }) => part.text).filter(Boolean).join("\n")
      : "";

    if (!text) {
      const blockReason = data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason;
      throw new Error(blockReason ? `Google returned no text (${blockReason})` : "Google returned an empty response");
    }

    return {
      text,
      usage: {
        total_tokens: data.usageMetadata?.totalTokenCount as number | undefined
      }
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function prepareContextForModel(providerId: string, model: string, modeId: string, context?: string) {
  if (modeId !== "true" || !context) {
    return { context, extraTokens: 0, compressed: false };
  }

  if (estimateTokenCount(context) <= TRUE_MODE_CONTEXT_COMPRESSION_THRESHOLD_TOKENS) {
    return { context, extraTokens: 0, compressed: false };
  }

  const compressed = await compressTrueModeContext(providerId, model, context);
  return {
    context: compressed.context,
    extraTokens: compressed.tokens,
    compressed: true
  };
}

async function compressTrueModeContext(providerId: string, model: string, context: string) {
  const chunks = splitContextForCompression(context);
  const chunkSummaries: string[] = [];
  let tokens = 0;

  for (const [index, chunk] of chunks.entries()) {
    const response = await callProvider(
      providerId,
      model,
      "You compress long chat context for a new True mode chat. Preserve facts, decisions, user preferences, constraints, open tasks, code/file references, and unresolved questions. Remove repetition, filler, and stale detail. Do not invent information.",
      `Compress context chunk ${index + 1} of ${chunks.length}. Return dense notes only.`,
      chunk
    );
    chunkSummaries.push(response.text);
    tokens += response.usage?.total_tokens || estimateTokenCount(chunk);
  }

  const joinedSummary = chunkSummaries
    .map((summary, index) => `Chunk ${index + 1} summary:\n${summary}`)
    .join("\n\n");

  const finalResponse = await callProvider(
    providerId,
    model,
    "You merge compressed chat context for a new True mode chat. Keep only details that are likely to matter in the next answer. Preserve concrete facts, constraints, decisions, and pending tasks. Do not invent information.",
    `Merge these summaries into a single compressed context under approximately ${TRUE_MODE_COMPRESSED_CONTEXT_TOKENS.toLocaleString()} tokens.`,
    joinedSummary
  );

  tokens += finalResponse.usage?.total_tokens || estimateTokenCount(joinedSummary);

  return {
    context: `Compressed context from the previous True mode chat:\n${finalResponse.text}`,
    tokens
  };
}

function splitContextForCompression(context: string) {
  const maxChars = TRUE_MODE_CONTEXT_CHUNK_TOKENS * CHARS_PER_TOKEN_ESTIMATE;
  const chunks: string[] = [];

  for (let start = 0; start < context.length; start += maxChars) {
    chunks.push(context.slice(start, start + maxChars));
  }

  return chunks;
}

function getSimulatedResponse(providerId: string, modeId: string, userTask: string): string {
  const providerName = providerId === "google" ? "Google" : "OpenAI";

  if (modeId === "true") {
    return `### SureAI True (simulated)\n\nTask: "${userTask}"\n\nAdd the ${providerName} server API key to call the live model. This preview shows the routing UI only.`;
  }
  if (modeId === "research") {
    return `### SureAI Research (simulated)\n\nTask: "${userTask}"\n\nConfigure the ${providerName} server API key for live research-style answers.`;
  }
  if (modeId === "fast") {
    return `### SureAI Fast (simulated)\n\nProcessed: **${userTask}** - enable the ${providerName} server API key for live responses.`;
  }
  return `### SureAI Deep Work (simulated)\n\nTask: "${userTask}"\n\nSet the ${providerName} server API key for live reasoning output.`;
}

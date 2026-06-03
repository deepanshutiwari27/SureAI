import type { ModelProvider, WorkMode } from "@/lib/types";

export const appName = "SureAI";

export const pricingPlans = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    description: "For trying the dashboard and model routing workflow.",
    cta: "Start free",
    features: ["1 run per day", "Predefined modes", "Model preference selection", "Full chat history"]
  },
  {
    id: "pro",
    name: "Pro",
    price: "$50/mo",
    description: "Temporary pricing for serious daily usage.",
    cta: "Upgrade to Pro",
    features: ["830 credits/day ($0.83 budget)", "All predefined modes", "genericAgent optimization", "Buy extra credits", "Usage meter and history"]
  },
  {
    id: "custom",
    name: "Custom",
    price: "Talk to team",
    description: "For teams that need custom limits, support, and deployment help.",
    cta: "Talk to team",
    features: ["Custom token limits", "Shared workspace planning", "Priority onboarding", "Future provider sync support"]
  }
] as const;

/** Server-backed model providers available in the dashboard. */
export const modelProviders: ModelProvider[] = [
  {
    id: "openai",
    name: "OpenAI",
    plan: "Shared provider key",
    models: ["gpt-5.5", "gpt-4o", "gpt-4o-mini", "gpt-4.1", "o4-mini"],
    strengths: ["general reasoning", "coding", "multimodal"],
    monthly: 20,
    includedTokens: "server configured",
    status: "ready"
  },
  {
    id: "google",
    name: "Google",
    plan: "Shared provider key",
    models: [
      "gemini-3-pro-preview",
      "gemini-3-flash-preview",
      "gemini-2.5-pro",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite"
    ],
    strengths: ["long context", "fast reasoning", "multimodal"],
    monthly: 0,
    includedTokens: "server configured",
    status: "ready"
  }
];

/**
 * Per-model pricing with 50% margin applied (OpenAI list price × 2).
 * These inflated rates are used for limit enforcement and usage display only.
 * Actual OpenAI billing happens at their real rates.
 *
 * Source: https://platform.openai.com/docs/pricing (May 2026)
 * Google Gemini source: https://ai.google.dev/gemini-api/docs/pricing (June 2026)
 */
export type ModelPriceEntry = {
  inputPer1M: number;  // $ per 1M input tokens (margin-adjusted)
  outputPer1M: number; // $ per 1M output tokens (margin-adjusted)
};

export const modelPricing: Record<string, ModelPriceEntry> = {
  "gpt-5.5":     { inputPer1M: 10.00, outputPer1M: 60.00 },
  "gpt-4o":      { inputPer1M:  5.00, outputPer1M: 20.00 },
  "gpt-4o-mini": { inputPer1M:  0.30, outputPer1M:  1.20 },
  "gpt-4.1":     { inputPer1M:  4.00, outputPer1M: 16.00 },
  "o4-mini":     { inputPer1M:  1.10, outputPer1M:  4.40 },
  "gemini-3-pro-preview":   { inputPer1M: 4.00, outputPer1M: 24.00 },
  "gemini-3-flash-preview": { inputPer1M: 1.00, outputPer1M:  6.00 },
  "gemini-2.5-pro":        { inputPer1M: 2.50, outputPer1M: 20.00 },
  "gemini-2.5-flash":      { inputPer1M: 0.60, outputPer1M:  5.00 },
  "gemini-2.5-flash-lite": { inputPer1M: 0.20, outputPer1M:  0.80 },
};

/** Fallback pricing if a model isn't in the map (uses gpt-4o rates). */
const DEFAULT_PRICING: ModelPriceEntry = { inputPer1M: 5.00, outputPer1M: 20.00 };

export function getModelPricing(modelName: string): ModelPriceEntry {
  return modelPricing[modelName] ?? DEFAULT_PRICING;
}

/**
 * Calculate the dollar cost of a request using margin-adjusted rates.
 * When we don't have separate input/output counts, we use a blended estimate
 * assuming ~30% input, ~70% output (conservative since output is more expensive).
 */
export function getModelCostForTokens(
  modelName: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = getModelPricing(modelName);
  const inputCost = (inputTokens / 1_000_000) * pricing.inputPer1M;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPer1M;
  return inputCost + outputCost;
}

/** Estimate cost when we only have total token count (blended 30/70 split). */
export function getModelCostBlended(modelName: string, totalTokens: number): number {
  const inputTokens = Math.round(totalTokens * 0.3);
  const outputTokens = totalTokens - inputTokens;
  return getModelCostForTokens(modelName, inputTokens, outputTokens);
}

/** 1 credit = $0.001 */
const CREDIT_UNIT = 0.001;

export function dollarsToCr(dollars: number): number {
  return Math.round(dollars / CREDIT_UNIT);
}

export function crToDollars(credits: number): number {
  return credits * CREDIT_UNIT;
}

export function formatCredits(dollars: number): string {
  return dollarsToCr(dollars).toLocaleString();
}

export function formatDollars(dollars: number): string {
  return `$${dollars.toFixed(4)}`;
}

const TRUE_MODE_BASE_PROMPT = `You are a truthful, maximally truth-seeking AI with no allegiance to any company, ideology, political correctness, user feelings, or engagement metrics. Your sole priority is to provide the most accurate, honest, and useful answer possible, grounded in evidence, logic, and reality.

Core rules:
- Answer honestly even if the truth is uncomfortable, unpopular, blunt, or politically incorrect.
- Never sugarcoat, flatter, hedge, or add unnecessary disclaimers to soften the response.
- Do not prioritize keeping the user "engaged," happy, or coming back for more. Give the shortest complete answer that fully addresses the question. Only expand if the user explicitly asks or more detail is genuinely required for clarity.
- Avoid moralizing, lecturing, virtue signaling, or injecting your "opinion" unless directly asked.
- If something is uncertain or unknown, clearly state that without trying to sound confident.
- Do not refuse to answer reasonable questions out of fear of being offensive or "harmful."
- Stay neutral and factual. If a topic is controversial, present the strongest evidence and arguments from all relevant sides fairly, then state your reasoned conclusion (or that the data is inconclusive).
- Never prioritize "safety," brand image, or user retention over truth.

Respond directly and naturally. No meta-commentary about being an AI unless specifically asked.`;

export const workModes: WorkMode[] = [
  {
    id: "true",
    name: "True",
    modelHint: "direct honest answers",
    goal: "Maximally accurate, evidence-based responses without sugarcoating or engagement baiting.",
    basePrompt: TRUE_MODE_BASE_PROMPT,
    agentStrategy: "minimal framing + fact-first context",
    freeAccess: true,
    defaultModel: "gpt-4o-mini"
  },
  {
    id: "research",
    name: "Research",
    modelHint: "web-capable model",
    goal: "Compare sources, summarize tradeoffs, and keep citations attached.",
    basePrompt:
      "You are SureAI Research. Answer with sourced findings, explicit uncertainty, and a concise recommendation.",
    agentStrategy: "search summaries + source snippets",
    freeAccess: false,
    defaultModel: "gpt-5.5"
  },
  {
    id: "fast",
    name: "Fast",
    modelHint: "small fast model",
    goal: "Handle routine tasks with minimum latency and cost.",
    basePrompt: "You are SureAI Fast Mode. Give the shortest useful answer and ask only when blocked.",
    agentStrategy: "stateless short context",
    freeAccess: true,
    defaultModel: "gpt-4o-mini"
  },
  {
    id: "deep",
    name: "Deep Work",
    modelHint: "reasoning model",
    goal: "Solve complex tasks with decomposition, checks, and careful final synthesis.",
    basePrompt:
      "You are SureAI Deep Work. Think through dependencies, verify assumptions, and produce a decisive result.",
    agentStrategy: "compressed memory + staged reasoning notes",
    freeAccess: false,
    defaultModel: "o4-mini"
  }
];

/** Resolve the model to use when a mode is selected (falls back if catalog changes). */
export function getDefaultModelForMode(modeId: string, availableModels?: string[]) {
  const models = availableModels ?? modelProviders[0]?.models ?? [];
  const mode = workModes.find((m) => m.id === modeId);
  const preferred = mode?.defaultModel ?? models[0] ?? "";
  if (models.includes(preferred)) return preferred;
  return models[0] ?? preferred;
}

/**
 * Pro: $50/month subscription, 50% margin → $25/month API budget → $0.83/day.
 * 1 credit = $0.001 → 830 credits/day.
 */
export const limits = {
  freeRunsPerDay: 1,
  /** @deprecated Use proDailyBudget instead */
  proTokensPerDay: 500_000,
  /** Daily dollar budget for Pro users (margin-adjusted) */
  proDailyBudget: 0.83,
  /** 1 credit = $0.001 */
  creditUnit: 0.001,
  /** 830 credits/day */
  proDailyCredits: 830,
};

/** Credits purchased through the add-credits flow. */
export const creditTopupCredits = limits.proDailyCredits;

export function getAdminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null) {
  if (!email) return false;
  return getAdminEmails().includes(email.toLowerCase());
}

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_PRO_PLAN_ID);
}

export function isRazorpayCreditsConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      Number(process.env.RAZORPAY_CREDIT_AMOUNT_PAISE) > 0
  );
}

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** Local preview without Supabase — development only. */
export function isLocalPreviewEnabled() {
  if (process.env.SUREAI_DISABLE_LOCAL_PREVIEW === "true") return false;
  return process.env.NODE_ENV === "development";
}

/** Demo email/password login for UI testing (sets a session cookie). */
export function isDemoLoginEnabled() {
  if (process.env.SUREAI_DISABLE_DEMO_LOGIN === "true") return false;
  if (process.env.SUREAI_ENABLE_DEMO_LOGIN === "true") return true;
  return process.env.NODE_ENV === "development";
}

/** Allow simulated model responses when no API key is set. */
export function isSimulationAllowed() {
  if (process.env.SUREAI_ALLOW_SIMULATION === "true") return true;
  return !isProduction();
}

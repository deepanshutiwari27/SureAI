import { modelProviders, workModes } from "@/lib/config";

const MAX_TASK_CHARS = 32_000;
const MAX_CONTEXT_CHARS = 1_000_000;

export type RunRequestBody = {
  modeId: string;
  providerId: string;
  modelName: string;
  userTask: string;
  context?: string;
};

export function parseRunRequestBody(payload: unknown):
  | { ok: true; data: RunRequestBody }
  | { ok: false; error: string } {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Invalid request body." };
  }

  const body = payload as Record<string, unknown>;

  const modeId = typeof body.modeId === "string" ? body.modeId.trim() : "";
  const providerId = typeof body.providerId === "string" ? body.providerId.trim() : "";
  const modelName = typeof body.modelName === "string" ? body.modelName.trim() : "";
  const userTask = typeof body.userTask === "string" ? body.userTask.trim() : "";
  const context = typeof body.context === "string" ? body.context.trim() : undefined;

  if (!modeId || !providerId || !modelName || !userTask) {
    return { ok: false, error: "modeId, providerId, modelName, and userTask are required." };
  }

  if (userTask.length > MAX_TASK_CHARS) {
    return { ok: false, error: `Task exceeds ${MAX_TASK_CHARS} characters.` };
  }

  if (context && context.length > MAX_CONTEXT_CHARS) {
    return { ok: false, error: `Context exceeds ${MAX_CONTEXT_CHARS} characters.` };
  }

  const mode = workModes.find((item) => item.id === modeId);
  const provider = modelProviders.find((item) => item.id === providerId);

  if (!mode || !provider || !provider.models.includes(modelName)) {
    return { ok: false, error: "Invalid mode, provider, or model." };
  }

  return {
    ok: true,
    data: { modeId, providerId, modelName, userTask, context: context || undefined }
  };
}

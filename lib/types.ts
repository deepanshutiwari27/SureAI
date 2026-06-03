export type PlanId = "free" | "pro" | "custom";
export type ProviderStatus = "ready" | "connect" | "draft";

export type ModelProvider = {
  id: string;
  name: string;
  plan: string;
  models: string[];
  strengths: string[];
  monthly: number;
  includedTokens: string;
  status: ProviderStatus;
};

export type WorkMode = {
  id: string;
  name: string;
  modelHint: string;
  goal: string;
  basePrompt: string;
  agentStrategy: string;
  freeAccess: boolean;
  /** OpenAI model id to select when this mode is chosen */
  defaultModel: string;
};

export type UsageSummary = {
  plan: PlanId;
  runsToday: number;
  /** @deprecated Use dollarsToday instead */
  tokensToday: number;
  freeRunLimit: number;
  /** @deprecated Use proDailyBudget instead */
  proDailyTokenLimit: number;
  /** Accumulated dollar cost today (margin-adjusted rates) */
  dollarsToday: number;
  /** Daily dollar budget for Pro users */
  proDailyBudget: number;
  /** Credits used today (1 credit = $0.001) */
  creditsToday: number;
  /** Purchased credit balance available to supplement daily allowance */
  creditBalance: number;
  /** Daily credit limit for Pro users */
  proDailyCredits: number;
};

export type RunHistory = {
  id: string;
  created_at: string;
  mode_id: string;
  provider_id: string;
  model_name: string;
  user_task: string;
  context: string | null;
  assistant_text: string;
  simulated: boolean;
  raw_tokens: number;
  optimized_tokens: number;
  saved_tokens: number;
  /** Dollar cost of this run (margin-adjusted) */
  cost_dollars: number;
  status: "estimated" | "blocked" | "completed";
};

/** @deprecated Use RunHistory */
export type RunMetadata = RunHistory;

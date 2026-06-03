import { redirect } from "next/navigation";
import {
  getDefaultModelForMode,
  getModelCostBlended,
  dollarsToCr,
  isDemoLoginEnabled,
  isLocalPreviewEnabled,
  isSupabaseConfigured,
  limits,
  modelProviders,
  workModes
} from "@/lib/config";
import { DEMO_SESSION_COOKIE, DEMO_USER_ID, demoLogin } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import type { PlanId, RunHistory, UsageSummary } from "@/lib/types";

export type AppUser = {
  id: string;
  email: string | null;
};

async function getDemoSessionUser(): Promise<AppUser | null> {
  if (!isDemoLoginEnabled()) return null;
  const cookieStore = await cookies();
  if (cookieStore.get(DEMO_SESSION_COOKIE)?.value !== "1") return null;
  return {
    id: DEMO_USER_ID,
    email: demoLogin.email
  };
}

export async function getAppUser(): Promise<AppUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      return {
        id: user.id,
        email: user.email ?? null
      };
    }
  }

  const demoUser = await getDemoSessionUser();
  if (demoUser) return demoUser;

  if (!isSupabaseConfigured() && isLocalPreviewEnabled()) {
    return {
      id: "local-preview",
      email: "preview@sureai.local"
    };
  }

  return null;
}

export async function requireAppUser() {
  const user = await getAppUser();
  if (!user) redirect("/login");
  return user;
}

export async function getUserPlan(userId: string): Promise<PlanId> {
  if (!isSupabaseConfigured() || userId === "local-preview" || userId === DEMO_USER_ID) return "pro";

  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("plan").eq("id", userId).maybeSingle();

  return (data?.plan as PlanId | undefined) || "free";
}

export async function getUsageSummary(userId: string): Promise<UsageSummary> {
  const plan = await getUserPlan(userId);

  if (!isSupabaseConfigured() || userId === "local-preview" || userId === DEMO_USER_ID) {
    return {
      plan,
      runsToday: 0,
      tokensToday: 0,
      freeRunLimit: limits.freeRunsPerDay,
      proDailyTokenLimit: limits.proTokensPerDay,
      dollarsToday: 0,
      proDailyBudget: limits.proDailyBudget,
      creditsToday: 0,
      creditBalance: 0,
      proDailyCredits: limits.proDailyCredits,
    };
  }

  const supabase = await createClient();
  const since = new Date();
  since.setHours(0, 0, 0, 0);

  const { data } = await supabase
    .from("runs")
    .select("optimized_tokens, model_name, cost_dollars")
    .eq("user_id", userId)
    .gte("created_at", since.toISOString());

  const runsToday = data?.length || 0;
  const tokensToday = data?.reduce((sum, run) => sum + Number(run.optimized_tokens || 0), 0) || 0;

  // Calculate dollar cost: prefer persisted cost_dollars, fall back to blended estimate
  const dollarsToday = data?.reduce((sum, run) => {
    const cost = Number(run.cost_dollars || 0);
    if (cost > 0) return sum + cost;
    // Legacy rows without cost_dollars: estimate from tokens + model
    return sum + getModelCostBlended(run.model_name || "gpt-4o", Number(run.optimized_tokens || 0));
  }, 0) || 0;

  const { data: profile } = await supabase.from("profiles").select("credit_balance").eq("id", userId).maybeSingle();
  const creditBalance = Number(profile?.credit_balance || 0);

  return {
    plan,
    runsToday,
    tokensToday,
    freeRunLimit: limits.freeRunsPerDay,
    proDailyTokenLimit: limits.proTokensPerDay,
    dollarsToday,
    proDailyBudget: limits.proDailyBudget,
    creditsToday: dollarsToCr(dollarsToday),
    creditBalance,
    proDailyCredits: limits.proDailyCredits,
  };
}

export async function getRunHistory(userId: string): Promise<RunHistory[]> {
  if (!isSupabaseConfigured() || userId === "local-preview" || userId === DEMO_USER_ID) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("runs")
    .select(
      "id, created_at, mode_id, provider_id, model_name, user_task, context, assistant_text, simulated, raw_tokens, optimized_tokens, saved_tokens, cost_dollars, status"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data || []) as RunHistory[];
}

export function getDefaultProviderAndModel(modeId?: string) {
  const provider = modelProviders[0];
  const resolvedModeId = modeId ?? workModes[0]?.id ?? "true";
  return {
    providerId: provider.id,
    modelName: getDefaultModelForMode(resolvedModeId, provider.models)
  };
}

export function getAllowedModes(plan: PlanId) {
  return plan === "free" ? workModes.filter((mode) => mode.freeAccess) : workModes;
}

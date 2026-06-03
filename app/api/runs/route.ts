import { NextResponse } from "next/server";
import { estimateTokens } from "@/lib/estimate";
import { getAppUser, getUsageSummary } from "@/lib/app-data";
import { getModelCostBlended, dollarsToCr, isSupabaseConfigured, limits, workModes } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { callModelAPI } from "@/lib/model-api";
import { parseRunRequestBody } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getAppUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseRunRequestBody(payload);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { modeId, providerId, modelName, userTask, context } = parsed.data;
  const mode = workModes.find((item) => item.id === modeId)!;

  const usage = await getUsageSummary(user.id);

  if (usage.plan === "free" && !mode.freeAccess) {
    return NextResponse.json({ error: "This mode requires Pro." }, { status: 403 });
  }

  if (usage.plan === "free" && usage.runsToday >= usage.freeRunLimit) {
    return NextResponse.json({ error: "Free plan allows one run per day." }, { status: 402 });
  }

  const preEstimate = estimateTokens({
    basePrompt: mode.basePrompt,
    userTask,
    context,
    useGenericAgent: true,
    compactContext: true
  });

  const estimatedCost = getModelCostBlended(modelName, preEstimate.optimizedTokens);
  const estimatedCredits = dollarsToCr(estimatedCost);

  let extraCreditsNeeded = 0;
  if (usage.plan === "pro") {
    const dailyRemaining = Math.max(0, limits.proDailyCredits - usage.creditsToday);
    const availableCredits = dailyRemaining + usage.creditBalance;
    if (estimatedCredits > availableCredits) {
      return NextResponse.json(
        { error: `Not enough credits. ${availableCredits} credits remaining.` },
        { status: 402 }
      );
    }

    extraCreditsNeeded = Math.max(0, estimatedCredits - dailyRemaining);
  }

  const result = await callModelAPI({
    providerId,
    modelName,
    modeId: mode.id,
    basePrompt: mode.basePrompt,
    userTask,
    context
  });

  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.httpStatus ?? 503 }
    );
  }

  if (isSupabaseConfigured() && user.id !== "local-preview" && user.id !== "demo-preview") {
    const supabase = await createClient();

    if (usage.plan === "pro" && extraCreditsNeeded > 0) {
      const { error: balanceError } = await supabase
        .from("profiles")
        .update({ credit_balance: Math.max(0, usage.creditBalance - extraCreditsNeeded) })
        .eq("id", user.id);

      if (balanceError) {
        console.error("Failed to deduct purchased credits:", balanceError.message);
      }
    }

    const { error } = await supabase.from("runs").insert({
      user_id: user.id,
      mode_id: mode.id,
      provider_id: providerId,
      model_name: modelName,
      user_task: userTask,
      context: result.compressedContext || context || null,
      assistant_text: result.text,
      simulated: result.simulated,
      raw_tokens: result.roughTokens,
      optimized_tokens: result.optimizedTokens,
      saved_tokens: result.savedTokens,
      cost_dollars: result.costDollars,
      status: "completed"
    });

    if (error) {
      console.error("Failed to persist run:", error.message);
      return NextResponse.json({ error: "Could not save run history." }, { status: 500 });
    }
  }

  return NextResponse.json({
    text: result.text,
    roughTokens: result.roughTokens,
    optimizedTokens: result.optimizedTokens,
    savedTokens: result.savedTokens,
    savingsPercent: result.savingsPercent,
    simulated: result.simulated,
    contextCompressed: result.contextCompressed ?? false,
    compressedContext: result.compressedContext,
    costDollars: result.costDollars,
    costCredits: dollarsToCr(result.costDollars),
    creditBalance: Math.max(0, usage.creditBalance - extraCreditsNeeded),
    status: "completed"
  });
}

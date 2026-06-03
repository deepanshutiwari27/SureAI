export type EstimateInput = {
  basePrompt?: string;
  userTask?: string;
  context?: string;
  useGenericAgent?: boolean;
  compactContext?: boolean;
};

export function estimateTokens(input: EstimateInput) {
  const text = `${input.basePrompt || ""}\n${input.userTask || ""}\n${input.context || ""}`;
  const roughTokens = Math.max(0, Math.ceil(text.trim().length / 4));
  const genericAgentSavings = input.useGenericAgent ? 0.38 : 0;
  const contextSavings = input.compactContext ? 0.22 : 0;
  const totalSavings = Math.min(0.55, genericAgentSavings + contextSavings);
  const optimizedTokens = roughTokens === 0 ? 0 : Math.max(1, Math.ceil(roughTokens * (1 - totalSavings)));

  return {
    roughTokens,
    optimizedTokens,
    savedTokens: Math.max(0, roughTokens - optimizedTokens),
    savingsPercent: Math.round(totalSavings * 100)
  };
}

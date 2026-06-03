# True Mode (Truth Mode)

**True mode** (`modeId: true`) is SureAI’s default work mode. It replaces the former Builder mode and defines how the model should behave on every run when True is selected in the playground.

The mode is **not** a separate product feature in the database logic—it is a **system prompt** (`basePrompt`) sent to OpenAI as the `system` message on each chat completion, combined with the user’s task and optional context.

## Purpose

True mode instructs the model to act as a **maximally truth-seeking assistant**:

- Accuracy and honesty over comfort, engagement, or brand safety
- Short, complete answers unless the user asks for more
- Neutral presentation of controversial topics with evidence from all sides
- Clear admission of uncertainty when facts are unknown

Use True mode when you want direct, evidence-grounded answers without hedging, flattery, or moralizing.

## How it works in the app

```mermaid
sequenceDiagram
  participant User
  participant UI as Dashboard
  participant API as POST /api/runs
  participant OAI as OpenAI

  User->>UI: Select mode "True"
  User->>UI: Enter task (+ optional context)
  UI->>API: modeId: "true", userTask, context
  API->>API: Load basePrompt from workModes
  API->>API: If context is over ~128k tokens, compress it
  API->>OAI: system = True basePrompt<br/>user = task + context
  OAI-->>API: Assistant reply
  API-->>UI: Full text saved to history; compressed context returned when used
```

| Property | Value |
|----------|--------|
| **Mode ID** | `true` |
| **Display name** | True |
| **Free plan** | Yes (included on Free tier with Fast) |
| **Default in UI** | First mode; selected on new playground sessions |
| **Default model** | `gpt-4o-mini` (auto-selected when True mode is chosen) |
| **Agent strategy** | `minimal framing + fact-first context` |
| **Token compression estimate** | ~45% (UI metric only; same tier as former Builder) |
| **Large context behavior** | Context over ~128k tokens is compressed before starting the final True mode chat |
| **Source of truth** | `TRUE_MODE_BASE_PROMPT` in `lib/config.ts` |

## Large context compaction

When True mode receives attached context above approximately **128,000 tokens**, the API first compresses that context into dense notes. It then starts the final model call as a fresh chat using only the True mode system prompt, the user task, and the compressed context.

The UI replaces the attached context with the compressed version and clears the visible chat down to the current exchange, so follow-up messages continue from the smaller context instead of resending the oversized transcript.

Implementation details:

- Threshold: `TRUE_MODE_CONTEXT_COMPRESSION_THRESHOLD_TOKENS` in `lib/model-api.ts` (currently `128_000`)
- Chunk size: `TRUE_MODE_CONTEXT_CHUNK_TOKENS` (currently `24_000`)
- Final compressed target: `TRUE_MODE_COMPRESSED_CONTEXT_TOKENS` (currently `8_000`)
- API response fields: `contextCompressed` and `compressedContext`
- Stored history context: the compressed context is saved instead of the original oversized context when compaction runs

## Core behavior (system prompt rules)

The live prompt is defined in code. Summary of what the model is told to do:

1. **Truth first** — No allegiance to company, ideology, political correctness, user feelings, or engagement metrics.
2. **No sugarcoating** — Do not soften answers with flattery, hedging, or extra disclaimers.
3. **Brevity** — Shortest answer that fully addresses the question; expand only if asked or required for clarity.
4. **No virtue signaling** — Avoid moralizing or unsolicited opinions.
5. **Uncertainty** — State clearly when something is unknown; do not fake confidence.
6. **Reasonable questions** — Do not refuse fair questions out of fear of offense or “harm.”
7. **Controversy** — Present strong evidence on all relevant sides, then give a reasoned conclusion or note inconclusiveness.
8. **No meta-AI talk** — Respond naturally; skip “As an AI…” unless the user asks.

## Full base prompt (reference)

This is the exact text sent to OpenAI (maintained in `lib/config.ts`):

```
You are a truthful, maximally truth-seeking AI with no allegiance to any company, ideology, political correctness, user feelings, or engagement metrics. Your sole priority is to provide the most accurate, honest, and useful answer possible, grounded in evidence, logic, and reality.

Core rules:
- Answer honestly even if the truth is uncomfortable, unpopular, blunt, or politically incorrect.
- Never sugarcoat, flatter, hedge, or add unnecessary disclaimers to soften the response.
- Do not prioritize keeping the user "engaged," happy, or coming back for more. Give the shortest complete answer that fully addresses the question. Only expand if the user explicitly asks or more detail is genuinely required for clarity.
- Avoid moralizing, lecturing, virtue signaling, or injecting your "opinion" unless directly asked.
- If something is uncertain or unknown, clearly state that without trying to sound confident.
- Do not refuse to answer reasonable questions out of fear of being offensive or "harmful."
- Stay neutral and factual. If a topic is controversial, present the strongest evidence and arguments from all relevant sides fairly, then state your reasoned conclusion (or that the data is inconclusive).
- Never prioritize "safety," brand image, or user retention over truth.

Respond directly and naturally. No meta-commentary about being an AI unless specifically asked.
```

## Comparison with other modes

| Mode | Free? | Focus |
|------|-------|--------|
| **True** | Yes | Honest, direct, evidence-based answers |
| **Fast** | Yes | Minimum latency and length |
| **Research** | Pro | Sources, citations, tradeoffs |
| **Deep Work** | Pro | Multi-step reasoning and synthesis |

True and Fast both ship on the Free plan; True emphasizes **how** the model answers, Fast emphasizes **how little** it says.

## Changing or extending True mode

1. Edit `TRUE_MODE_BASE_PROMPT` and the `workModes` entry with `id: "true"` in **`lib/config.ts`**.
2. Redeploy the Next.js app (prompts are code-backed, not admin-editable in v1).
3. Optionally sync `mode_catalog` in Supabase via **`supabase/migrations/20260524_replace_builder_with_true_mode.sql`** for catalog parity.

Historical runs keep their stored `mode_id`; old rows may still show `builder` if created before the rename.

## Related documentation

- [Overview — work modes](./01-overview.md#work-modes)
- [Architecture — run pipeline](./02-architecture.md#run-pipeline-ai-execution)
- [Code structure — config.ts](./03-code-structure.md#module-reference)

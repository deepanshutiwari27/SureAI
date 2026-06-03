# SureAI Overview

## What is SureAI?

**SureAI** is a production-ready **Next.js web application** that gives users a unified dashboard for running AI tasks. Instead of managing API keys in the browser, users sign in, pick a **work mode** (True, Research, Fast, Deep Work), choose an **OpenAI model**, send a prompt, and receive a response—with usage limits, billing, and **full chat history** persisted per user.

Think of it as a **hosted AI playground** with:

- Authentication and per-user data isolation
- **True mode** — default truth-seeking system prompt for honest, evidence-first answers
- Automatic True-mode compaction for attached context above approximately 128k tokens
- Subscription tiers (Free / Pro / Custom)
- Server-side OpenAI calls (keys never exposed to the client)
- Token optimization metrics (estimated savings from compact routing)
- Admin visibility into configuration health

```mermaid
flowchart LR
  subgraph Users
    U[End user]
    A[Admin]
  end

  subgraph SureAI["SureAI App (Next.js)"]
    M[Marketing site]
    D[Dashboard playground]
    H[Chat history]
    B[Billing]
  end

  subgraph Backend["Server & data"]
    API[API routes]
    SB[(Supabase)]
    OAI[OpenAI API]
    ST[Stripe]
    GH[GitHub API]
  end

  U --> M
  U --> D
  U --> H
  U --> B
  A --> Admin[Admin panel]
  D --> API
  API --> SB
  API --> OAI
  B --> ST
  API --> GH
```

## Core concepts

### Work modes

Modes are **predefined agent personalities** with fixed system prompts and routing strategies. Users cannot invent custom modes in v1—they select from the catalog in `lib/config.ts`.

| Mode ID | Name | Free plan? | Purpose |
|---------|------|------------|---------|
| `true` | True | Yes | Honest, evidence-based answers · default model `gpt-4o-mini` |
| `fast` | Fast | Yes | Short, low-latency answers · default model `gpt-4o-mini` |
| `research` | Research | Pro only | Sourced comparisons · default model `gpt-5.5` |
| `deep` | Deep Work | Pro only | Multi-step reasoning · default model `o4-mini` |

Changing mode in the dashboard **automatically selects** that mode’s default model (you can still override it in the Model menu).

See **[True mode (truth mode)](./TRUE_MODE.md)** for the full system prompt, behavior rules, and how to customize it.

### True mode (truth mode)

**True** is the flagship and **default** mode in the dashboard. It uses a dedicated system prompt (`TRUE_MODE_BASE_PROMPT` in `lib/config.ts`) that tells the model to prioritize accuracy over comfort, engagement, or brand-safe hedging.

```mermaid
flowchart TD
  subgraph TrueMode["True mode run"]
    SEL[User selects True + model]
    TASK[User task + optional context]
    COMPACT{Context over ~128k tokens?}
    CTX[Compress context for fresh chat]
    SYS[System prompt: truth-seeking rules]
    OAI[OpenAI chat completion]
    OUT[Direct, evidence-based reply]
  end

  SEL --> TASK
  TASK --> COMPACT
  COMPACT -->|Yes| CTX
  COMPACT -->|No| SYS
  CTX --> SYS
  SYS --> OAI
  OAI --> OUT
```

**What True mode optimizes for:**

| Priority | Behavior |
|----------|----------|
| Accuracy | Answers grounded in evidence, logic, and reality |
| Honesty | Uncomfortable or unpopular truths stated plainly |
| Brevity | Shortest complete answer; no engagement baiting |
| Neutrality | Fair treatment of controversial topics; clear uncertainty |
| Directness | No meta “as an AI” commentary unless asked |

**What True mode avoids:** sugarcoating, flattery, moralizing, virtue signaling, refusing reasonable questions for “safety,” and long disclaimers that soften the message.

True mode is available on the **Free** plan (along with Fast). Pro users can still use True alongside Research and Deep Work.

If attached context grows beyond approximately **128,000 tokens**, True mode first compresses the context into dense notes, then starts the final model request as a fresh chat using the True system prompt, the current user task, and the compressed context. The dashboard replaces the attached context field with the compressed version so follow-up prompts continue from the smaller context.

### Model providers

The app uses **shared server API keys** (`OPENAI_API_KEY`, plus `GOOGLE_API_KEY` or `GEMINI_API_KEY` for Gemini). All users route through the same provider configuration; usage is metered per account, not per user API key.

Available models in the UI:

- `gpt-5.5`
- `gpt-4o`
- `gpt-4o-mini`
- `gpt-4.1`
- `o4-mini` (reasoning-style API parameters)
- `gemini-3-pro-preview`
- `gemini-3-flash-preview`
- `gemini-2.5-pro`
- `gemini-2.5-flash`
- `gemini-2.5-flash-lite`

### Plans and limits

| Plan | Runs | Tokens | Modes |
|------|------|--------|-------|
| **Free** | 1 per day | N/A (run-based) | True, Fast |
| **Pro** | Unlimited* | 500K optimized tokens/day (fair use) | All modes |
| **Custom** | Negotiated | Negotiated | Sales / onboarding |

\*Subject to fair-use token cap on Pro.

### genericAgent

A **shared GitHub repository** can be linked for future context optimization. The `/api/generic-agent/status` endpoint checks branch connectivity (authenticated). Token estimates in the UI assume genericAgent-style context compression, while True mode has a live compaction path for oversized pasted context.

## User journeys

### 1. Sign up and land on the dashboard

```mermaid
sequenceDiagram
  actor User
  participant Web as SureAI (browser)
  participant SB as Supabase Auth
  participant Dash as Dashboard

  User->>Web: Visit /signup
  Web->>SB: signUp(email, password)
  SB-->>Web: Session cookie
  Web->>Dash: Redirect /dashboard
  Dash-->>User: Playground + usage meter
```

### 2. Execute an AI run

```mermaid
sequenceDiagram
  actor User
  participant UI as DashboardClient
  participant API as POST /api/runs
  participant OAI as OpenAI
  participant DB as Supabase runs

  User->>UI: Select True (or other mode) + enter task
  UI->>API: modeId, modelName, userTask, context
  API->>API: Auth + plan limits + validation
  API->>API: True mode compacts context if over ~128k tokens
  API->>OAI: Chat completion
  OAI-->>API: Assistant text + usage
  API->>DB: Insert full chat row
  API-->>UI: text, tokens, simulated flag, compressed context when used
  UI-->>User: Render reply in playground
```

### 3. Review chat history

Past runs appear on **Dashboard → History** with expandable threads: user prompt, optional context, assistant reply, and token stats. Data is scoped to the logged-in user via Row Level Security (RLS).

### 4. Upgrade to Pro

From **Billing**, users start Stripe Checkout. On `checkout.session.completed`, a webhook upgrades `profiles.plan` to `pro`.

## What SureAI is not (v1)

- Not a multi-tenant BYOK (bring-your-own-key) product yet
- Not a real-time streaming chat product (responses are request/response)
- Not a codebase indexer (context is pasted manually; very large True-mode context is compacted after submission)
- Anthropic / Perplexity providers are not wired in this release; OpenAI and Google Gemini are available through shared server keys

## Technology stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| UI | React 19, Tailwind CSS, Lucide icons |
| Auth & DB | Supabase (Auth + Postgres + RLS) |
| Payments | Stripe Checkout + webhooks |
| AI | OpenAI Chat Completions API |
| Language | TypeScript |

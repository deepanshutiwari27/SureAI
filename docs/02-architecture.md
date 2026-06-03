# Architecture

This document describes how SureAI is structured at runtime: layers, integrations, and data flow.

## High-level system architecture

```mermaid
flowchart TB
  subgraph Client["Browser (Client)"]
    Pages[App Router pages]
    DC[DashboardClient<br/>client component]
    AuthF[AuthForm]
  end

  subgraph Edge["Next.js Edge / Node"]
    MW[middleware.ts]
    RSC[Server Components]
    API[Route Handlers<br/>app/api/*]
  end

  subgraph Lib["Shared libraries (lib/)"]
    CFG[config.ts]
    AD[app-data.ts]
    MA[model-api.ts]
    VAL[validation.ts]
    ENV[env.ts]
  end

  subgraph External["External services"]
    SB[(Supabase)]
    OAI[OpenAI]
    STR[Stripe]
    GHB[GitHub]
  end

  Pages --> RSC
  DC --> API
  AuthF --> SB
  MW --> SB
  RSC --> AD
  RSC --> CFG
  API --> AD
  API --> MA
  API --> VAL
  API --> ENV
  AD --> SB
  MA --> OAI
  API --> STR
  API --> GHB
```

## Deployment topology

A typical production deployment looks like this:

```mermaid
flowchart LR
  User((User)) --> CDN[Vercel / CDN]
  CDN --> Next[Next.js server]
  Next --> Supa[Supabase Cloud]
  Next --> OpenAI[api.openai.com]
  Next --> Stripe[Stripe API]
  Next --> GitHub[api.github.com]

  Stripe --> Webhook[POST /api/stripe/webhook]
  Webhook --> Next
```

| Component | Role |
|-----------|------|
| **Next.js host** | SSR, API routes, static assets, security headers |
| **Supabase** | Auth sessions, Postgres, RLS policies |
| **OpenAI** | Model inference (server-side only) |
| **Stripe** | Subscription checkout and plan upgrades |
| **GitHub** | Optional genericAgent repo health check |

## Authentication architecture

SureAI uses **Supabase Auth** with the `@supabase/ssr` package for cookie-based sessions.

```mermaid
flowchart TD
  REQ[Incoming request] --> MW[middleware.ts]
  MW --> UPD[updateSession in lib/supabase/middleware.ts]
  UPD --> REF[Refresh session if needed]
  REF --> NEXT[Continue to page/API]

  subgraph Server read
    RSC[Server Component / Route] --> SC[createClient in lib/supabase/server.ts]
    SC --> COOKIES[Read/write cookies]
    SC --> GETUSER[getUser]
  end

  subgraph Client auth
    LOGIN[AuthForm] --> BC[createClient in lib/supabase/browser.ts]
    BC --> SBAPI[Supabase Auth API]
  end

  subgraph Dev only
    NOPROD{Supabase configured?}
    NOPROD -->|No, NODE_ENV=development| PREVIEW[local-preview user in app-data]
    NOPROD -->|No, production| DENY[401 / redirect login]
  end
```

**Production rule:** Without Supabase env vars, `getAppUser()` returns `null` in production—no anonymous dashboard access.

**Development rule:** When Supabase is unset and `NODE_ENV=development`, a synthetic `local-preview` user allows UI testing (history is not persisted).

## Run pipeline (AI execution)

The most important server path is `POST /api/runs`:

```mermaid
flowchart TD
  START[POST /api/runs] --> AUTH{Authenticated?}
  AUTH -->|No| E401[401]
  AUTH -->|Yes| PARSE[parseRunRequestBody]
  PARSE -->|Invalid| E400[400]
  PARSE -->|OK| MODE[Resolve mode from workModes<br/>e.g. true = truth prompt]
  MODE --> PLAN{Plan allows mode?}
  PLAN -->|Free + Pro mode| E403[403]
  PLAN --> USAGE{Within daily limit?}
  USAGE -->|No| E402[402]
  USAGE --> EST[estimateTokens pre-check]
  EST --> CALL[callModelAPI]
  CALL --> KEY{Selected provider key set?}
  KEY -->|No, production| E503[503 if production and no key]
  KEY -->|No, dev with simulation| SIM[Simulated response]
  KEY -->|Yes| PREP[Prepare context]
  PREP --> COMPACT{True mode and context > ~128k tokens?}
  COMPACT -->|Yes| SUM[Compress chunks + merge summary]
  COMPACT -->|No| OAI[Provider HTTP request]
  SUM --> OAI
  OAI --> SAVE{Supabase + real user?}
  SAVE -->|Yes| INSERT[Insert runs row with full chat]
  SAVE --> RESP[JSON response to client]
```

### True-mode large context compaction

`lib/model-api.ts` treats oversized True-mode context as a two-stage request:

1. Estimate attached context size using the same rough `chars / 4` token heuristic.
2. If context exceeds approximately **128,000 tokens**, split it into ~24k-token chunks.
3. Ask OpenAI to compress each chunk into dense notes that preserve facts, decisions, constraints, file/code references, unresolved questions, and user preferences.
4. Merge chunk summaries into one compressed context target of about **8,000 tokens**.
5. Start the final True-mode answer as a fresh chat with the True system prompt, the user task, and the compressed context.

The API response includes `contextCompressed: true` and `compressedContext` when compaction runs. `DashboardClient` replaces the attached context field with that compressed text and resets the visible chat to the current exchange.

### Token metrics

`lib/estimate.ts` and `lib/model-api.ts` compute:

- **Rough tokens** — character-based estimate or provider `usage.total_tokens`
- **Optimized tokens** — rough minus a mode-specific savings percentage (genericAgent narrative)
- **Saved tokens** — difference displayed in the UI

These metrics are stored on each run for usage dashboards and history summaries.

## Billing architecture

```mermaid
sequenceDiagram
  participant User
  participant Billing as /dashboard/billing
  participant Checkout as POST /api/stripe/checkout
  participant Stripe
  participant Webhook as POST /api/stripe/webhook
  participant DB as profiles table

  User->>Billing: Click Upgrade to Pro
  Billing->>Checkout: Form POST
  Checkout->>Stripe: checkout.sessions.create
  Stripe-->>User: Hosted checkout page
  User->>Stripe: Pay
  Stripe->>Webhook: checkout.session.completed
  Webhook->>DB: upsert plan = pro
```

The service role client (`lib/supabase/admin.ts`) bypasses RLS for webhook writes.

## Component architecture (dashboard)

```mermaid
flowchart TB
  DL[dashboard/layout.tsx<br/>Server] --> RS[requireAppUser]
  RS --> AS[AppShell]
  AS --> DP[dashboard/page.tsx<br/>Server]
  DP --> DC[DashboardClient<br/>Client]

  DC --> MODE[Mode selector]
  DC --> MODEL[OpenAI model select]
  DC --> CHAT[Message list]
  DC --> FORM[Task + context form]
  FORM --> FETCH[fetch /api/runs]

  CHAT --> MD[MarkdownContent]
  CHAT --> TR[TokenReport]
```

History uses a parallel structure:

- `history/page.tsx` (server) → `getRunHistory` → `RunHistoryList` (client) → `MarkdownContent`

## Configuration sources

```mermaid
flowchart LR
  subgraph Code first
    CFG[lib/config.ts<br/>modes, providers, plans, limits]
  end

  subgraph Database seeded
    MC[mode_catalog]
    PC[provider_catalog]
  end

  subgraph Runtime
    UI[Dashboard UI] --> CFG
    Admin[Admin page] --> CFG
    Admin -.->|future| MC
  end
```

Today, the **live product** reads modes and providers from `lib/config.ts`. Supabase catalog tables are seeded for future admin-driven editing.

## Security boundaries

```mermaid
flowchart TB
  subgraph Public
    HOME[/]
    LOGIN[/login, /signup]
  end

  subgraph Authenticated
    DASH[/dashboard/*]
    RUNS[POST /api/runs]
    GAS[GET /api/generic-agent/status]
  end

  subgraph Admin only
    ADMIN[/admin]
  end

  subgraph Server secret never in browser
    OAI_KEY[OPENAI_API_KEY]
    SRK[SUPABASE_SERVICE_ROLE_KEY]
    STRIPE_K[STRIPE_SECRET_KEY]
    GH[GITHUB_TOKEN]
  end

  RUNS --> OAI_KEY
  Webhook --> SRK
  Webhook --> STRIPE_K
  GAS --> GH
```

See [Data & security](./04-data-and-security.md) for RLS and validation details.

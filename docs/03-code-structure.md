# Code Structure

This guide maps the repository layout to responsibilities. Paths are relative to the project root.

## Repository tree

```
Sureai/
├── app/                    # Next.js App Router (pages, layouts, API)
├── components/             # React UI components
├── lib/                    # Business logic, integrations, types
├── supabase/               # SQL schema and migrations
├── docs/                   # Project documentation (you are here)
├── middleware.ts           # Session refresh on every request
├── next.config.mjs         # Next.js + security headers
├── tailwind.config.ts      # Design tokens and theme
├── package.json
├── .env.example
└── README.md
```

## `app/` — routes and API

Next.js 15 uses the **App Router**: folders define URLs; `page.tsx` renders UI; `route.ts` defines HTTP handlers.

```mermaid
flowchart TD
  subgraph app["app/"]
    ROOT[page.tsx<br/>Marketing /]
    LOGIN[login/page.tsx]
    SIGNUP[signup/page.tsx]
    AUTH_CB[auth/callback/route.ts]
    LOGOUT[logout/route.ts]

    subgraph dash["dashboard/"]
      DL[layout.tsx + AppShell]
      DP[page.tsx → DashboardClient]
      DH[history/page.tsx]
      DU[usage/page.tsx]
      DB[billing/page.tsx]
    end

    ADMIN[admin/page.tsx]

    subgraph api["api/"]
      RUNS[runs/route.ts]
      STRIPE_C[stripe/checkout/route.ts]
      STRIPE_W[stripe/webhook/route.ts]
      GA[generic-agent/status/route.ts]
    end
  end
```

### Public pages

| File | Route | Type | Purpose |
|------|-------|------|---------|
| `app/page.tsx` | `/` | Server | Marketing hero, features, pricing |
| `app/login/page.tsx` | `/login` | Server | Wraps `AuthForm` (login) |
| `app/signup/page.tsx` | `/signup` | Server | Wraps `AuthForm` (signup) |
| `app/layout.tsx` | * | Server | Root HTML, fonts, global styles |

### Protected dashboard

| File | Route | Purpose |
|------|-------|---------|
| `app/dashboard/layout.tsx` | `/dashboard/*` | Calls `requireAppUser()`, wraps children in `AppShell` with usage |
| `app/dashboard/page.tsx` | `/dashboard` | Loads providers/modes/API key status; renders `DashboardClient` |
| `app/dashboard/history/page.tsx` | `/dashboard/history` | Loads `getRunHistory()`, renders `RunHistoryList` |
| `app/dashboard/usage/page.tsx` | `/dashboard/usage` | Usage summary display |
| `app/dashboard/billing/page.tsx` | `/dashboard/billing` | Plans + Stripe checkout form |

### Auth routes

| File | Method | Purpose |
|------|--------|---------|
| `app/auth/callback/route.ts` | GET | OAuth / email confirm: exchange code for session |
| `app/logout/route.ts` | POST | Sign out and redirect home |

### API routes

| File | Method | Purpose |
|------|--------|---------|
| `app/api/runs/route.ts` | POST | Authenticated AI run: validate → limits → OpenAI → persist history |
| `app/api/stripe/checkout/route.ts` | POST | Create Stripe Checkout session, redirect |
| `app/api/stripe/webhook/route.ts` | POST | Verify signature, upgrade user to Pro |
| `app/api/generic-agent/status/route.ts` | GET | Authenticated GitHub branch status |

`app/api/runs/route.ts` also passes through the True-mode large context path: when `callModelAPI` sees True mode with attached context over approximately 128k tokens, it compresses that context before the final OpenAI answer and returns the compressed context to the client.

### Admin

| File | Route | Purpose |
|------|-------|---------|
| `app/admin/page.tsx` | `/admin` | Config health (Supabase, OpenAI, Stripe, admin list); mode/provider catalog read-only |

Access: `isAdminEmail(user.email)` from `ADMIN_EMAILS` env.

## `components/` — UI layer

```mermaid
flowchart TB
  subgraph components
  subgraph app_c["app/"]
    AS[app-shell.tsx<br/>Sidebar nav + usage]
    DC[dashboard-client.tsx<br/>Playground chat UI]
    RHL[run-history-list.tsx<br/>Expandable history]
    MC[markdown-content.tsx<br/>Markdown + code blocks]
    UM[usage-meter.tsx]
    TT[theme-toggle.tsx]
  end
  subgraph auth_c["auth/"]
    AF[auth-form.tsx<br/>Email + Google OAuth]
  end
  end
```

| Component | Client? | Used by |
|-----------|---------|---------|
| `AppShell` | Server | All dashboard pages, admin |
| `DashboardClient` | **Yes** | Main playground: modes, model, chat, `fetch('/api/runs')` |
| `RunHistoryList` | **Yes** | History page: expandable past conversations |
| `MarkdownContent` | **Yes** | Renders assistant markdown in dashboard + history |
| `AuthForm` | **Yes** | Login/signup |
| `UsageMeter` | Server | Usage page |
| `ThemeToggle` | **Yes** | Dark/light in sidebar |

**Convention:** Interactive UI (state, `fetch`, clipboard) is `"use client"`. Data loading and auth gates stay in Server Components.

## `lib/` — core logic

```mermaid
flowchart LR
  subgraph lib
    CFG[config.ts]
    TYPES[types.ts]
    AD[app-data.ts]
    MA[model-api.ts]
    EST[estimate.ts]
    VAL[validation.ts]
    ENV[env.ts]
    DEMO[demo.ts]
    STR[stripe.ts]

    subgraph supabase
      SRV[server.ts]
      BR[browser.ts]
      ADM[admin.ts]
      MID[middleware.ts]
    end
  end

  app --> AD
  app --> CFG
  app --> MA
  AD --> SRV
  MA --> ENV
  API_runs[api/runs] --> VAL
  API_runs --> MA
```

### Module reference

| Module | Responsibility |
|--------|----------------|
| **`config.ts`** | App name, `pricingPlans`, `modelProviders`, `workModes`, `TRUE_MODE_BASE_PROMPT` (True/truth mode), `limits`, admin helpers |
| **`types.ts`** | `PlanId`, `ModelProvider`, `WorkMode`, `UsageSummary`, `RunHistory` |
| **`app-data.ts`** | `getAppUser`, `requireAppUser`, `getUserPlan`, `getUsageSummary`, `getRunHistory`, `getAllowedModes` |
| **`model-api.ts`** | `callModelAPI`, `callOpenAI`, `getApiKeyConfigMap`, live OpenAI error propagation, simulation fallback (dev only) |
| **`estimate.ts`** | Pre-run token estimates with genericAgent savings assumptions |
| **`validation.ts`** | `parseRunRequestBody` — schema checks, length limits, allowlist mode/model |
| **`env.ts`** | `isProduction`, `isLocalPreviewEnabled`, `isSimulationAllowed` |
| **`demo.ts`** | Hard-coded dev demo credentials (login page only) |
| **`stripe.ts`** | `getStripe()` singleton |

True-mode compaction lives in `lib/model-api.ts`. The key constants are `TRUE_MODE_CONTEXT_COMPRESSION_THRESHOLD_TOKENS`, `TRUE_MODE_CONTEXT_CHUNK_TOKENS`, and `TRUE_MODE_COMPRESSED_CONTEXT_TOKENS`. Validation in `lib/validation.ts` allows large context payloads so this server-side compaction path can run.

### Supabase clients

| File | Used where | Key type |
|------|------------|----------|
| `lib/supabase/server.ts` | Server Components, route handlers | Anon + user session cookies |
| `lib/supabase/browser.ts` | `AuthForm` client | Anon |
| `lib/supabase/admin.ts` | Stripe webhook | **Service role** (server only) |
| `lib/supabase/middleware.ts` | `middleware.ts` | Session refresh |

## `supabase/` — database

| File | Purpose |
|------|---------|
| `schema.sql` | Full schema for new projects: tables, RLS, triggers, seeds |
| `migrations/20260523_add_run_chat_content.sql` | Add chat columns to existing `runs` tables |

### Tables (conceptual)

```mermaid
erDiagram
  auth_users ||--o| profiles : has
  auth_users ||--o{ runs : owns
  profiles {
    uuid id PK
    text email
    text plan
    text stripe_customer_id
  }
  runs {
    uuid id PK
    uuid user_id FK
    text mode_id
    text provider_id
    text model_name
    text user_task
    text context
    text assistant_text
    boolean simulated
    int raw_tokens
    int optimized_tokens
    int saved_tokens
    text status
    timestamptz created_at
  }
  mode_catalog {
    text id PK
    text name
    text base_prompt
    boolean free_access
  }
  provider_catalog {
    text id PK
    jsonb models
    text status
  }
```

## `middleware.ts`

Runs on almost all paths (excluding static assets). Delegates to `updateSession` so Supabase auth cookies stay fresh before Server Components read the session.

## Request path cheat sheet

| User action | Primary code path |
|-------------|-------------------|
| Open dashboard | `dashboard/layout.tsx` → `requireAppUser` → `AppShell` |
| Send chat message | `DashboardClient.executeRun` → `POST app/api/runs/route.ts` → `callModelAPI` |
| View history | `history/page.tsx` → `getRunHistory` → `RunHistoryList` |
| Upgrade plan | `billing/page.tsx` form → `stripe/checkout/route.ts` → webhook → `profiles.plan` |
| Admin check | `admin/page.tsx` → `isAdminEmail` |

For oversized True-mode context, the send-message path continues through `prepareContextForModel` and `compressTrueModeContext` in `lib/model-api.ts` before the final model call.

## Extending the codebase

| Goal | Start here |
|------|------------|
| Add a work mode | `lib/config.ts` → `workModes`; seed `mode_catalog` |
| Edit True / truth mode prompt | `lib/config.ts` → `TRUE_MODE_BASE_PROMPT`; see [TRUE_MODE.md](./TRUE_MODE.md) |
| Add OpenAI model | `modelProviders[0].models` + allowlist in `validation.ts` |
| Add provider (e.g. Anthropic) | New branch in `model-api.ts`, env key, `config.ts` entry |
| Change free/pro limits | `lib/config.ts` → `limits`; usage checks in `app/api/runs/route.ts` |
| Persist more fields per run | `supabase/schema.sql` + insert in `app/api/runs/route.ts` + `RunHistory` type |

To change True-mode compaction behavior, start in `lib/model-api.ts` and adjust `TRUE_MODE_CONTEXT_COMPRESSION_THRESHOLD_TOKENS`, `TRUE_MODE_CONTEXT_CHUNK_TOKENS`, or `TRUE_MODE_COMPRESSED_CONTEXT_TOKENS`.

## TypeScript path aliases

Imports use `@/` → project root (configured in `tsconfig.json`):

```typescript
import { workModes } from "@/lib/config";
import { DashboardClient } from "@/components/app/dashboard-client";
```

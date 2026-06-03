# Data & Security

## Data stored per run

Each successful run creates one row in `public.runs`:

| Column | Description |
|--------|-------------|
| `user_task` | User prompt from the playground |
| `context` | Optional attached context (logs, snippets) |
| `assistant_text` | Full model response |
| `simulated` | `true` if no live OpenAI key was used |
| `mode_id`, `provider_id`, `model_name` | Routing metadata |
| `raw_tokens`, `optimized_tokens`, `saved_tokens` | Usage metrics |
| `status` | `completed`, `estimated`, or `blocked` |
| `created_at` | Timestamp (UTC) |

**Not stored separately:** system/base prompts (e.g. True mode’s truth-seeking prompt lives in `lib/config.ts` and is re-sent each run), API keys, or Stripe payment details.

When True mode compacts attached context over approximately **128,000 tokens**, the `context` value saved for that run is the compressed context used in the final model request, not the original oversized text.

## Row Level Security (RLS)

All user tables have RLS enabled in `supabase/schema.sql`.

```mermaid
flowchart TD
  subgraph runs policies
    SEL[SELECT: auth.uid = user_id]
    INS[INSERT: auth.uid = user_id]
  end

  subgraph profiles policies
    PSEL[SELECT: auth.uid = id]
    PUPD[UPDATE: auth.uid = id]
  end

  User[Authenticated user] --> SEL
  User --> INS
  User --> PSEL
  User --> PUPD

  Webhook[Stripe webhook<br/>service role] --> Bypass[Bypasses RLS]
  Bypass --> profiles
```

| Table | Policy | Effect |
|-------|--------|--------|
| `profiles` | Owner read/update | Users see only their plan |
| `runs` | Owner read/insert | Users see only their chat history |
| `mode_catalog` | Authenticated read | Enabled modes only |
| `provider_catalog` | Authenticated read | Enabled providers only |

The **service role** client is used only in `app/api/stripe/webhook/route.ts` and must never be exposed to the browser.

## API input validation

`lib/validation.ts` enforces:

- Required fields: `modeId`, `providerId`, `modelName`, `userTask`
- Max length: **32,000** chars (task), **1,000,000** chars (context)
- Allowlist: mode must exist in `workModes`; model must be in `modelProviders` for the provider

The high context limit exists so the server can accept large True-mode payloads and compact them before the final OpenAI call.

Invalid payloads return **400** before any OpenAI call (saves cost and reduces abuse surface).

## Authentication rules

| Environment | Supabase configured | Behavior |
|-------------|---------------------|----------|
| Production | No | No user session → dashboard/API blocked |
| Production | Yes | Real Supabase Auth required |
| Development | No | Synthetic `local-preview` user (no DB writes) |
| Development | Yes | Real auth |

Demo credentials (`lib/demo.ts`) appear on the login page **only** when Supabase is empty and `isLocalPreviewEnabled()` is true.

## OpenAI security

- Provider API keys are read only in `lib/model-api.ts` on the server
- OpenAI errors are logged server-side; quota and request failures are surfaced to clients as user-friendly messages
- HTTP timeout: **120 seconds** (`AbortController`)
- `max_tokens` / `max_completion_tokens` capped at **4096**

## HTTP security headers

`next.config.mjs` sets:

- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` restricting camera/mic/geo
- `poweredByHeader: false`

## Protected endpoints

| Endpoint | Auth required |
|----------|---------------|
| `POST /api/runs` | Yes |
| `GET /api/generic-agent/status` | Yes |
| `POST /api/stripe/checkout` | Yes (blocks `local-preview`) |
| `POST /api/stripe/webhook` | Stripe signature only |

## Admin access

Admin is **not** a database role—it is an email allowlist:

```env
ADMIN_EMAILS=you@company.com,teammate@company.com
```

`isAdminEmail()` in `lib/config.ts` gates `/admin`. Keep this list small and audited.

## Privacy considerations

- Chat history is user-scoped; operators with Supabase dashboard access can read raw rows
- For GDPR-style deletion, delete `auth.users` row (cascades to `profiles` and `runs`)
- Consider retention policies (not implemented in v1) for old `runs` rows

## Environment variable classification

```mermaid
flowchart LR
  subgraph Public["NEXT_PUBLIC_*"]
    URL[NEXT_PUBLIC_SUPABASE_URL]
    ANON[NEXT_PUBLIC_SUPABASE_ANON_KEY]
    APP[NEXT_PUBLIC_APP_URL]
    PRICE[NEXT_PUBLIC_STRIPE_PRO_PRICE_ID]
  end

  subgraph Secret["Server only — never commit"]
    OAI[OPENAI_API_KEY]
    SRK[SUPABASE_SERVICE_ROLE_KEY]
    STR[STRIPE_SECRET_KEY]
    WH[STRIPE_WEBHOOK_SECRET]
    GH[GITHUB_TOKEN]
  end
```

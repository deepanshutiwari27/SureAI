# SureAI Project Map (Visual Summary)

One-page visual index of the entire application. For details, follow the linked docs.

## Product at a glance

```
┌─────────────────────────────────────────────────────────────────┐
│                         SureAI Platform                          │
├─────────────────────────────────────────────────────────────────┤
│  Marketing (/)  →  Auth (/login)  →  Dashboard (/dashboard)   │
│                                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ Playground  │  │ Chat History │  │ Usage · Billing · Admin│ │
│  │ True+Modes  │  │ Full threads │  │ Plans · Stripe · Config│ │
│  └──────┬──────┘  └──────┬───────┘  └───────────┬────────────┘ │
│         │                │                       │              │
│         └────────────────┼───────────────────────┘              │
│                          ▼                                      │
│              POST /api/runs  →  OpenAI  →  Supabase runs        │
└─────────────────────────────────────────────────────────────────┘
```

## Layer diagram

```
┌──────────────────────────────────────────────────────────┐
│ Presentation                                              │
│  app/*.tsx  ·  components/app/*  ·  components/auth/*    │
├──────────────────────────────────────────────────────────┤
│ Application API                                           │
│  app/api/runs  ·  stripe/*  ·  generic-agent/status      │
├──────────────────────────────────────────────────────────┤
│ Domain / services (lib/)                                  │
│  app-data · model-api · validation · estimate · config     │
├──────────────────────────────────────────────────────────┤
│ Infrastructure                                            │
│  supabase/*  ·  middleware  ·  env  ·  stripe            │
├──────────────────────────────────────────────────────────┤
│ External                                                  │
│  Supabase · OpenAI · Stripe · GitHub                      │
└──────────────────────────────────────────────────────────┘
```

## File count by area (approximate)

| Area | Role |
|------|------|
| `app/` | 17 routes/pages — routing shell |
| `components/` | 8 components — UI |
| `lib/` | 12 modules — business logic |
| `supabase/` | Schema + migrations |

## Documentation index

1. [Overview](./01-overview.md) — features and user journeys  
2. [True mode](./TRUE_MODE.md) — truth-seeking default prompt and rules  
3. [Architecture](./02-architecture.md) — flows and integrations  
4. [Code structure](./03-code-structure.md) — every folder explained  
5. [Data & security](./04-data-and-security.md) — RLS, validation, secrets  
6. [Setup & operations](./05-setup-and-operations.md) — deploy and runbooks  

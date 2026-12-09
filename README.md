# Subperonline (Suburban Toppers CRM)

Phase 1: UI shell with realistic mock data.
Phase 2: CRM functionality (data, persistence, auth) — TBD.

## Stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS v4 (`@theme` block in `src/app/globals.css`)
- Lucide React (icons)
- Recharts (area + donut charts)
- TanStack Table v8 (data tables)
- Space Grotesk (display) + Inter (UI), via `next/font/google`

## Develop

```bash
npm install
npm run dev
```

Open http://localhost:3000. `next dev` uses the local D1 and R2 bindings from `wrangler.jsonc` (`initOpenNextCloudflareForDev` in `next.config.ts`). Apply the local schema once first:

```bash
npm run db:migrate:local
```

Copy `.env.example` to `.env.local` for `next dev`. The PIN falls back to `1234` when `PIN_CODE` is unset.

## Cloudflare Workers

The app runs on Cloudflare Workers via [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare/get-started) (worker name `topperonline2`). Leads live in D1. An R2 bucket is bound for later file storage; nothing writes to it yet.

`npm run build` stays `next build` because the OpenNext CLI invokes that script. Use the scripts below for the Workers build.

| Script | What it does |
| --- | --- |
| `npm run preview` | Apply local D1 migrations, `opennextjs-cloudflare build`, then preview in workerd |
| `npm run deploy` | Build and deploy (needs the target Cloudflare account) |
| `npm run upload` | Build and upload a version without deploying it |
| `npm run db:migrate:local` | Apply `migrations/` to the local D1 database |
| `npm run db:migrate:remote` | Apply `migrations/` to the remote D1 database |
| `npm run cf-typegen` | Regenerate `cloudflare-env.d.ts` after binding changes (`--include-runtime false`, so Workers runtime types do not replace the DOM lib) |

Local preview state (including D1 rows) is kept in `.wrangler/` and survives preview restarts. Copy `.dev.vars.example` to `.dev.vars` before previewing. `.dev.vars`, `.env.local`, and `.wrangler/` are gitignored.

### Required secrets

Set these on the Worker. Do not commit them.

| Name | Purpose |
| --- | --- |
| `PIN_CODE` | PIN sign-in. Falls back to `1234` when unset. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. Read at request time on the server (clients, dashboard, stock). |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key. Server-only. Bypasses RLS. |

`NEXT_PUBLIC_SUPABASE_URL` is also a Next.js public env name. This app reads it with dynamic `process.env` access so a value set only at runtime is visible. Still set it for the **build** (Workers Builds "Build variables and secrets", or `.env.production` locally) if you later reference it as `process.env.NEXT_PUBLIC_SUPABASE_URL` — Next inlines that form at build time.

### Resources already in the account

| Binding | Resource |
| --- | --- |
| D1 `DB` | `topperonline2-db` (`database_id` `057749c5-8df0-456a-9038-40b0d7a987eb` in `wrangler.jsonc`) |
| R2 `STORAGE` | `topperonline2-storage` (`src/lib/storage.ts`; nothing writes objects yet) |

Do not create either resource again.

### Apply D1 migrations

From a machine logged into that Cloudflare account (`npx wrangler login`). This is not part of the Workers Builds build or deploy command. `migrations/0002_seed_leads.sql` inserts the demo leads the first time it runs.

```bash
npx wrangler d1 migrations apply topperonline2-db --remote
```

Add `-y` to skip the confirmation prompt (`npm run db:migrate:remote` does that). In a non-interactive shell Wrangler skips the prompt on its own.

### Runtime secrets

`wrangler secret put` publishes a new Worker version immediately. Prefer Settings > Variables and Secrets in the dashboard if a deploy is not wanted yet. Set:

```bash
npx wrangler secret put PIN_CODE
npx wrangler secret put NEXT_PUBLIC_SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

Build-time copies of the two Supabase variables belong under Settings > Build > Build variables and secrets (see below). `PIN_CODE` is read only at request time.

### Workers Builds (GitHub)

Connect the Worker in the Cloudflare dashboard: Workers & Pages > `topperonline2` > Settings > Build. Workers Builds does not read these commands from `wrangler.jsonc`.

Do not use `npm run build` or `npm run deploy` here. `npm run build` is only `next build`. `npm run deploy` builds and deploys, so using it as the deploy command builds twice. `npx opennextjs-cloudflare deploy` does not build; it deploys the `.open-next` output from the build command. `npx opennextjs-cloudflare preview` starts a local server and will hang CI.

| Setting | Value |
| --- | --- |
| Git account | GitHub account that owns `jennyriemer/topperonline2` |
| Git repository | `jennyriemer/topperonline2` |
| Git branch | `main` |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Preview command | `npx wrangler preview` |
| Root directory | `/` (repository root; leave blank if the form treats that as the root) |
| API token | The token Cloudflare creates for Workers Builds. It needs Workers Scripts (edit) and R2 (edit). Add D1 (edit) if deploy fails to bind `topperonline2-db`. Workers Routes (edit) is only needed after the custom domain below is restored. |

The production branch is `main`. Leave preview builds off until a deploy is intended. A non-production branch with previews enabled runs the build command, then the Preview command.

Node.js 24 is the Workers Builds default and satisfies Next.js 16.5. No `NODE_VERSION` override.

Build variables and secrets (Settings > Build > Build variables and secrets) are available to the build and deploy commands only, not to the running Worker:

| Name | Secret | Why |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | `/dashboard` is prerendered at build time and calls Supabase then |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Same build-time prerender |

Set the same Supabase values, plus `PIN_CODE`, as Worker runtime secrets (Settings > Variables and Secrets).

Deploy publishes `https://topperonline2.hosting-285.workers.dev` (`workers_dev: true` in `wrangler.jsonc`). The zone `suburbantoppers.net` is not on this account yet, so `www.suburbantoppers.net` is not a route. After that zone is active, add this back to `wrangler.jsonc`:

```jsonc
"routes": [
  { "pattern": "www.suburbantoppers.net", "custom_domain": true }
]
```

## Project structure

```
src/
  app/                  # Next.js App Router
    layout.tsx          # Root layout (fonts, metadata)
    page.tsx            # Redirects to /dashboard
    globals.css         # Design tokens (@theme) + base styles
    dashboard/          # Dashboard page
    clients/            # Clients list + [id] record
    leads/              # Leads & Outreach
    stock/              # Stock (3 tabs)
    schedule/           # Schedule (dual-location calendar)
    reports/            # Reports index + [type] sub-pages
    maintenance/        # Maintenance index + [section] sub-pages
  components/
    ui/                 # Bespoke design-system primitives
    layout/             # App shell, sidebar
    charts/             # Recharts wrappers
  lib/
    utils.ts            # cn(), formatters
    mock-data.ts        # Hardcoded placeholder data
```

## Design reference

The full visual spec is in `/DESIGN.md` at the repo root (or in the chat
where it was shared). The `@theme` block in `globals.css` is the single
source of truth for all design tokens.

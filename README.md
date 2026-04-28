# ScreenCapture Pro

A premium screenshot manager: a **Manifest V3 browser extension** for capturing
and tagging, plus a **Next.js 14 web app** to browse, organize, and share — all
backed by Supabase (Auth, Postgres with RLS, Storage) and Stripe for the Pro plan.

## Monorepo layout

```
apps/
  extension/   React 18 + Vite + Manifest V3 popup, background, content script
  web/         Next.js 14 (App Router) — gallery, modal, settings, share pages
packages/
  shared/      Cross-app types, Supabase row mappers, image utils, constants
supabase/
  migrations/  SQL schema, storage buckets, RLS policies
  functions/   Edge function: stripe-webhook
```

## Prerequisites

- Node.js ≥ 20.10
- pnpm ≥ 9 — install with **one** of:
  - `npm install -g pnpm@9` (simplest, no admin needed on Windows)
  - `corepack enable && corepack prepare pnpm@9.12.0 --activate` (run terminal as admin on Windows if `EPERM`)
- A Supabase account on [supabase.com](https://supabase.com)
- A Stripe account (test mode is fine — only needed for the paid plan)

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Create your Supabase project

1. Go to [supabase.com](https://supabase.com) → **New project**.
2. Pick a region close to you and set a database password.
3. Wait for provisioning (~1 min).

### 3. Run the SQL migrations (browser, no CLI required)

In the Supabase dashboard → **SQL Editor** → **New query**, paste and run
each of these files **in order**:

1. `supabase/migrations/20260428000001_init_schema.sql`
2. `supabase/migrations/20260428000002_storage_buckets.sql`
3. `supabase/migrations/20260428000003_rls_policies.sql`

Each migration is idempotent — safe to re-run.

> **Heads up:** do **not** run `drop schema public cascade` to "start fresh".
> Supabase relies on `public` for several internal mechanisms. The migrations
> are written to be self-sufficient and create what they need.

### 4. Configure auth & environment

In the dashboard → **Authentication → Providers**, enable **Email** and (for dev)
turn off *Confirm email* so signups don't require clicking a confirmation link.

Then copy the env template and paste your project credentials:

```bash
cp .env.example .env
```

You need from **Settings → API**:

| `.env` variable | Source |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` and `VITE_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `VITE_SUPABASE_ANON_KEY` | `anon public` key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (secret — server only) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` for dev |

Stripe values are only needed if you want to test billing — see below.

### 5. Run the web app

```bash
pnpm dev:web        # http://localhost:3000
```

Open [http://localhost:3000/signup](http://localhost:3000/signup), create an
account, and the `profiles` row is auto-created by the `handle_new_user`
trigger. The gallery starts empty.

### 6. Build the extension

```bash
pnpm dev:ext        # builds to apps/extension/dist with watch mode
pnpm build:ext      # production build
```

Then load `apps/extension/dist` in Chrome via
`chrome://extensions` → toggle **Developer mode** → **Load unpacked**.

The extension uses the same `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
as the web app — sign in with the same account and your captures land in the
gallery automatically.

## Optional: Stripe (Pro plan)

Stripe is only required if you want to enable the paid plan. Without it the
app works fine for everyone on the free tier (50 captures).

1. In Stripe → **Products**, create a recurring price (`$6/month`).
2. Copy the price id into `NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY` and the
   secret key into `STRIPE_SECRET_KEY`.
3. Deploy the webhook (one-shot CLI step):
   ```bash
   npm i -g supabase
   supabase login
   supabase link --project-ref <your-ref>
   supabase functions deploy stripe-webhook --no-verify-jwt
   supabase secrets set \
     STRIPE_SECRET_KEY=sk_test_... \
     STRIPE_WEBHOOK_SECRET=whsec_...
   ```
4. In Stripe → **Developers → Webhooks**, add an endpoint pointing to
   `https://<your-ref>.functions.supabase.co/stripe-webhook` and copy the
   signing secret into `STRIPE_WEBHOOK_SECRET`.

Subscriptions, upgrades, and cancellations now sync to `profiles.plan`
automatically.

## Keyboard shortcuts

- `Ctrl + Shift + S` — capture visible area
- `Ctrl + Shift + X` — capture selection (drag-to-crop overlay)

## Plans

- **Free** — 50 captures, up to 3 folders.
- **Pro** — unlimited captures and folders, billed via Stripe (`stripe-webhook`
  edge function syncs subscription state into `profiles.plan`).

## Architecture notes

- The extension stores its Supabase auth session in `chrome.storage.sync` via a
  custom storage adapter — sessions follow the user across devices on the same
  Chrome profile.
- The web app uses `@supabase/ssr` with a Next.js middleware that refreshes the
  session cookie on every request and gates `/gallery`, `/s/*`, and `/settings`.
- Storage paths follow `<userId>/<screenshotId>.jpg`; storage RLS uses
  `storage.foldername(name)[1] = auth.uid()` so each user only ever sees their
  own files.
- Public sharing goes through `share_links.token`; the public `/share/[token]`
  page reads via the service role client (bypassing RLS) and serves a 1-hour
  signed URL for the asset.
- All extensions used (`pgcrypto`, `citext`, `pg_trgm`) live in the
  `extensions` schema and are referenced fully qualified in the migrations
  (Supabase cloud convention).

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev:web` | Start the Next.js web app on `:3000` |
| `pnpm dev:ext` | Rebuild the extension on every change |
| `pnpm build` | Build every workspace |
| `pnpm typecheck` | Run TypeScript across workspaces |
| `pnpm lint` | ESLint everywhere |
| `pnpm format` | Prettier on the full repo |

## Local Supabase (advanced, optional)

If you prefer to run Supabase locally with Docker instead of the cloud:

```bash
npm i -g supabase
supabase start                # boots Postgres, Studio, Storage
supabase db reset             # applies the migrations from supabase/migrations
supabase gen types typescript --local > packages/shared/src/types/database.ts
```

Use the `URL`, `anon key`, and `service_role key` printed by `supabase start`
in your `.env`. Most contributors don't need this — the cloud path above is
faster.

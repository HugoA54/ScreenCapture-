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
- pnpm ≥ 9 (`corepack enable && corepack prepare pnpm@9.12.0 --activate`)
- Supabase CLI (`npm i -g supabase`)
- A Stripe account (test mode is fine)

## Setup

```bash
pnpm install
cp .env.example .env
# fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (mirrors for the extension build),
# SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
# NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY, NEXT_PUBLIC_APP_URL.
```

### Database

```bash
# Local Supabase stack
pnpm supabase:start
pnpm supabase:reset           # apply migrations from supabase/migrations
pnpm supabase:types           # regenerate packages/shared/src/types/database.ts
```

When deploying remotely:

```bash
supabase link --project-ref <ref>
supabase db push
supabase functions deploy stripe-webhook --no-verify-jwt
```

In the Stripe dashboard, point a webhook at
`https://<ref>.functions.supabase.co/stripe-webhook` and copy the signing secret
into `STRIPE_WEBHOOK_SECRET` for the function's environment.

### Web app

```bash
pnpm dev:web        # http://localhost:3000
pnpm build:web
```

### Extension

```bash
pnpm dev:ext        # builds to apps/extension/dist with watch mode
pnpm build:ext      # production build
pnpm --filter @screencapture/extension package   # zip for Chrome Web Store
```

Then load `apps/extension/dist` in Chrome via `chrome://extensions` →
"Load unpacked".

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

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev:web` / `pnpm dev:ext` | Start the web app or rebuild the extension on change |
| `pnpm build` | Build every workspace |
| `pnpm typecheck` | Run TypeScript across workspaces |
| `pnpm lint` | ESLint everywhere |
| `pnpm format` | Prettier on the full repo |
| `pnpm supabase:reset` | Reset the local DB and apply migrations |
| `pnpm supabase:types` | Regenerate the Supabase TypeScript types |

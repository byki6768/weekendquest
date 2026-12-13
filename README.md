# Weekend Quest! - What should I do this weekend?

A bright, animation-rich PWA that suggests weekend quests (Headspace x Revolut look). It doubles as a reference app
for animation, UX, responsive layouts and i18n.

- Next.js (App Router, TypeScript), Tailwind CSS v4, framer-motion, Zustand
- 3 languages (en default, ko, ja) with instant switching
- 3 separate layouts: `mobile_portrait` (default), `mobile_landscape`, `desktop`
- PWA via Serwist (installable, offline fallback)
- Works fully offline-of-keys: without API keys it uses curated mock quests and gradient photo placeholders

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000 (Turbopack, service worker disabled)
```

Production check (this is what the PWA uses):

```bash
npm run build      # next build --webpack (Serwist requires webpack)
npm start
```

## Scripts

| Script               | Purpose                                              |
| -------------------- | ---------------------------------------------------- |
| `npm run typecheck`  | TypeScript                                           |
| `npm run lint`       | ESLint                                               |
| `npm run check:i18n` | en / ko / ja key parity and placeholder checks       |
| `npm run test:e2e`   | Playwright (needs `npm run build` first)             |
| `npm run check`      | typecheck + lint + i18n                              |

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you have. Everything is optional.

| Variable                                | Used for                                   |
| --------------------------------------- | ------------------------------------------ |
| `GEMINI_API_KEY`, `GEMINI_MODEL`        | AI quest suggestions (server route only)   |
| `PEXELS_API_KEY`                        | Photos (server route only)                 |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`          | "Continue with Google" (public)            |
| `SESSION_SECRET`, `CRON_SECRET`         | Login cookie signing, cleanup job (server) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Accounts, progress, history (server)   |

Never commit `.env.local`. Keys are only read on the server except `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (a public client ID). Run `npm run check:setup` to see what is configured.

## Photos (Pexels)

Photos come from the Pexels API through `/api/photo`. The app shows the photographer credit and a
"Photos provided by Pexels" link next to every photo. Without a key a category gradient placeholder is shown.

## Deploy (Vercel)

1. Import the repository in Vercel (framework preset: Next.js).
2. Build command: `npm run build` (already uses webpack).
3. Add the environment variables above in Project Settings.

## Docs

Planning and design documents are in `docs/` (PRD, master design, protocol, animation guidebook, brainstorm,
motion tables, Cursor prompts, `screen_flow.md`, `motion_coverage_matrix.md`).

## Accounts
See docs/auth.md for the login / sign-up / My Page rules and the Supabase, Google and Vercel setup checklist.


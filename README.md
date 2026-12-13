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
| `UNSPLASH_ACCESS_KEY`                   | Photos (server route only; Pexels is disabled in code) |
| `NEXT_PUBLIC_FIREBASE_*`                | "Continue with Google" (public web config) |
| `FIREBASE_*`                            | Firestore accounts / history (server)      |
| `SESSION_SECRET`, `CRON_SECRET`         | Login cookie signing, cleanup job (server) |

Never commit `.env.local`. Keys are only read on the server except the public `NEXT_PUBLIC_FIREBASE_*` web config. Full setup walkthrough: `docs/setup_guide.md`. Run `npm run check:setup` to see what is configured.

## Photos (Unsplash)

Photos come from the Unsplash API through `/api/photo` (Pexels stays disabled unless `PEXELS_ENABLED` is switched on in code). The app shows the photographer credit and a
Unsplash link next to every photo, as the API guidelines require. Without a key a category gradient placeholder is shown.

### Lobby card photos
Each of the 7 lobby cards shows a semi-transparent (75-85 % opacity) Unsplash photo behind its gradient. The pool is stored
in the database (`wq_card_photos` in Firestore, or the local JSON file) and shared by all users: 5 photos per card at
first, then one new seasonal photo per card per day (`/api/cron/card-photos`, 03:23 KST), and photos older than 30 days
are deleted. A card changes its photo at a random 10-60 minute interval. A day that fails is skipped and retried the next
day. Without `UNSPLASH_ACCESS_KEY` the cards simply keep their gradient.

The picture in the level card is a photo too (`wq_hud_photos`): one photo per level theme (10) at first, then one new
photo per day, at most 30 photos / 30 days (oldest removed first). Tapping the photo steps back to the previous one (wraps
around); it is fully opaque. Without photos the drawn illustration stays.

## Deploy (Vercel)

1. Import the repository in Vercel (framework preset: Next.js).
2. Build command: `npm run build` (already uses webpack).
3. Add the environment variables above in Project Settings.

## Docs

Planning and design documents are in `docs/` (PRD, master design, protocol, animation guidebook, brainstorm,
motion tables, Cursor prompts, `screen_flow.md`, `motion_coverage_matrix.md`).

## Accounts
See docs/auth.md for the login / sign-up / My Page rules and the Firebase and Vercel setup checklist.


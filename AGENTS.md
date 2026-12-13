<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js-specific code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Weekend Quest! — Project Standards

Commercial-grade bright PWA ("Headspace x Revolut" look) that doubles as the reference **Animation / UX / Responsive / i18n sample app** for all future apps.
Planning documents live in `docs/` (see `docs/A4_cursor_prompts.md` for the master prompts).

## Stack
Next.js (App Router, TypeScript) · Tailwind CSS v4 · Framer Motion · Zustand · Lucide React · Firebase (Auth for Google + Firestore) · Gemini (`@google/genai`) · Unsplash API (photos; Pexels is a disabled spare, never used unless the owner asks for a code change) · Serwist (PWA) · dnd-kit (desktop grid reorder) · Playwright (QA).

## Non-negotiable rules
1. **English-only codebase.** Files, folders, variables, types, comments are English. Non-English drafts go to `src/legacy_non_english/` only. (User-facing strings live in the i18n JSON files; `docs/` may contain Korean content.)
2. **3-language i18n.** `src/i18n/en.json` (default), `ko.json`, `ja.json` must have identical key structure (`npm run check:i18n`). Quest content lives in `src/i18n/quests/{en,ko,ja}.json`. Language switching is instant (Zustand, no reload). Never hardcode user-facing text in components.
3. **3 separated layouts.** `src/layouts/mobile_portrait/` (default), `mobile_landscape/`, `desktop/`. Layout folders contain presentation only; business logic lives in `src/hooks/`, `src/lib/`, `src/store/`. SSR renders `mobile_portrait`; the viewport is detected after mount.
4. **Single-page state machine.** Screens: `lobby -> guestAuth (if no profile) -> timeframe -> aiLoading -> suggestions -> report`, plus `lab`. Transitions use `AnimatePresence`.
5. **Motion standards.** Micro feedback 0.15–0.2s; cards/modals spring (stiffness 300–360, damping 24–28); reward motion 0.5–2.0s and non-blocking. Prefer transform/opacity. Always respect `prefers-reduced-motion` via `useMotionPreference`. Touch targets >= 44px. Shared presets: `src/lib/motion/presets.ts`.
6. **Palette.** Soft pastel look with tactile paper grain. Tokens live in `src/app/globals.css` (`@theme`): canvas `#FBF8F4`, sunlit glow `#FFF0E1`, lavender mist `#F2EFFB`, ink `#353D52`, muted `#7D8699`. Wallet card gradients are pastel and defined in `src/lib/categories.ts` (dark ink text on cards). Textures: `--grain`, `.surface`, `.stage-bg`, `.card-finish`. Realistic UI kit (globals.css): `.surface` (raised panel), `.paper` (raised white control), `.well` (recessed input/track), `.glass`, `.gloss` (top light on coloured buttons), `.device-frame` + `.screen-glass` (desktop bezel); shadows come from the layered `--shadow-soft` / `--shadow-lift` tokens. The brand mark is `public/icons/logo.svg` (also the PWA icon source), rendered by `src/components/common/BrandLogo.tsx`.
6b. **Desktop = phone-style frame.** The desktop layout never stretches to fill the window: a ~460px rounded frame is centered on a pastel backdrop and reuses the portrait structure.
7. **Secrets** (`GEMINI_API_KEY`, `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY`, `FIREBASE_*`) are server-only. The app must work fully without any keys (mock data, placeholder photos, localStorage persistence).
8. **Git commits:** the repo identity is GitHub ID `byki6768`, email `byki6768@gmail.com`. Always **ask the user first** ("commit and push now?") and only run `git commit --trailer "Co-authored-by: Cursor <cursoragent@cursor.com>"` / `git push` after the user says yes, every single time. Pass the identity through the `GIT_AUTHOR_*` / `GIT_COMMITTER_*` environment variables for that command; never change git config.

## Delivery stack (remember this)
Code goes to GitHub (`https://github.com/byki6768/weekendquest.git`, branch `main`; first push: `git init`, `git add`, `git commit --trailer "Co-authored-by: Cursor <cursoragent@cursor.com>"`, `git branch -M main`, `git remote add origin ...`, `git push -u origin main`), Firebase is the single backend: Firebase Authentication provides "Sign in with Google" and Firestore (server-side Admin SDK) stores accounts / progress / search history (100 days); Vercel hosts the app. Supabase is on hold for a later app and is NOT used here. Setup guide: `docs/setup_guide.md`.

## Accounts (see `docs/auth.md`)
- App order: lobby (visitor preview) -> login -> (guest) nickname + MBTI screen -> lobby. Tapping a card or any protected button without an account goes to login. Login = Google, then "Enter as guest" right below it, then email / mobile number + password and "first time? sign up". Only `lobby` + `AUTH_SCREENS` (login / signup / guestSetup) are open to visitors.
- **Never** verify an email or send an SMS. Email and mobile number are plain IDs. The word is always "mobile number" (KO "휴대폰번호", JA "携帯電話番号"), never "phone number".
- Mobile-number inputs always have a country-code box on the left (default `+82`) and the number on the right (placeholder `10 1234 5678`); spaces, dashes and a leading 0 never matter (`normalizePhone`).
- Guests: nickname is the ID, data kept 72 hours. Members (Google / email / mobile): data kept 100 days since the last login. Passwords are hashed (scrypt) and can only be changed on My Page, never displayed.

## Workflow
Develop -> self-test with mock data (`npm run check`, `npm run build`, `npm run test:e2e`) -> fix -> serve on localhost for the user -> user-requested changes -> only then wire GitHub / Firebase / Vercel / API keys.

## Commands
`npm run dev` · `npm run build` (webpack, required by Serwist) · `npm run start` · `npm run check` · `npm run test:e2e`

# Weekend Quest! — Cursor 개발 지시용 마스터 프롬프트 (v2.0, Pexels 기준 개정판)

> **사용 방법:** Cursor Agent 모드에서 아래 프롬프트를 **Step 1 → Step 2A → Step 2B → Step 2C → Step 3** 순서대로 입력합니다. 각 단계 끝의 CHECKPOINT(완료 기준)를 통과한 뒤 다음 단계로 넘어갑니다.
>
> **v2.0 확정 사항:**
> - Step 2를 3개 큰 단계(2A/2B/2C)로 분할
> - 이미지 소스: **Pexels API** (키 없거나 실패 시 그라데이션+아이콘 플레이스홀더 폴백, 로컬 사진 미사용)
> - PWA: **Serwist + 최신 Next.js**
> - 화면 전환: **단일 페이지 + 화면 상태머신 + AnimatePresence / Hero(shared element) 전환**
> - 추가 반영: Cursor 규칙 영속화, 기획서 docs/ 정리, 레이아웃 분리 + 공용 로직, 모션 커버리지 매트릭스, XP·레벨 HUD, 접근성·성능, 백엔드 안전성, QA(i18n 키 검사 + Playwright), 흐름 명세, 데스크톱 그리드 재정렬(dnd-kit), 에셋·폰트 목록, 단계별 체크포인트·배포
>
> **진행 순서(운영 방침):** ① 개발 → ② 임의 데이터(mock)로 자체 테스트 → ③ 수정 → ④ localhost에서 사용자 확인 → ⑤ 추가 수정 → ⑥ GitHub / Firebase / Vercel / API 키 세팅은 사용자가 생성해서 전달하면 지정 위치에 기입.

---

## [Step 1] 프로젝트 세팅, 전역 규칙, 문서 정리

```text
You are a Senior Full-Stack & Motion UX Engineer.
We are building "Weekend Quest! - What should I do this weekend?", a commercial-grade bright PWA built with Next.js (latest, App Router, TypeScript), Tailwind CSS, Framer Motion, Zustand, Lucide React, Firebase, and deployed on Vercel. This app is also the reference "Animation / UX / Responsive / i18n sample app" for all future apps.

0. PROJECT MEMORY (do this first)
- Create `AGENTS.md` and `.cursor/rules/weekendquest-standards.mdc` (alwaysApply) that permanently encode: English-only codebase, 3-language i18n key parity, 3 separated layouts + shared logic, motion timing standards, reduced-motion rule, step-by-step checkpoint workflow, and "ask before every git commit which GitHub ID/email to use".
- Move the Korean planning docs into `docs/` with English file names (01_prd.md, 02_master_design.md, 03_biz_app_design_protocol.md, 04_animation_effects_guidebook.md, A1_brainstorm.md, A2_motion_summary_table.md, A3_screen_motion_guide.md, A4_cursor_prompts.md). Do not translate their contents. Keep any non-English drafts/resources only in `src/legacy_non_english/`.

1. GLOBAL STANDARDS
  1) ENGLISH-ONLY CODEBASE: files, folders, variables, types, comments are English.
  2) INSTANT 3-LANGUAGE i18n: `src/i18n/en.json` (default), `ko.json`, `ja.json`; identical key structure; switching via the top HUD toggle updates the UI instantly with Zustand (no reload). Add `scripts/check-i18n.mjs` that fails if keys differ, wired to `npm run check:i18n`.
  3) 3 SEPARATED LAYOUTS: `src/layouts/mobile_portrait/` (default), `mobile_landscape/` (40% preview / 60% wallet list), `desktop/` (fixed left sidebar + 3-column card grid). Layout folders contain presentation ONLY; all business logic lives in shared `src/hooks/` and `src/lib/`. `LayoutSwitcher.tsx`: SSR renders mobile_portrait by default, detects the viewport after mount (no hydration mismatch), and supports a manual override for demo/testing.
  4) SCREEN FLOW = single-page state machine in Zustand (`lobby -> gachaResult? -> guestAuth (if not logged in) -> timeframe -> aiLoading -> suggestions -> report`) with `AnimatePresence` transitions (slide/fade + Hero/Shared Element via `layoutId` where possible). Document it in `docs/screen_flow.md`.
  5) MOTION STANDARDS: micro feedback 0.15-0.2s; cards/modals spring (stiffness 300-360, damping 24-28); reward motions 0.5-2.0s and non-blocking. Animate transform/opacity where possible. Respect `prefers-reduced-motion` via a shared `useMotionPreference` hook. Touch targets >= 44px.
  6) FONTS: Plus Jakarta Sans and Noto Sans JP via `next/font/google`; Pretendard via CDN/local with per-language fallback; guard against text overflow in EN/KO/JA.

2. INSTALL & CONFIGURE
`framer-motion`, `zustand`, `lucide-react`, `zod`, `canvas-confetti`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `firebase`, `@google/genai`, `@serwist/next`, `serwist`; dev: `@playwright/test`. Configure the PWA with Serwist (if the Next bundler conflicts, document it and use the webpack build flag). Create `public/manifest.json`, icons, `.env.example` (GEMINI_API_KEY, GEMINI_MODEL, PEXELS_API_KEY, NEXT_PUBLIC_FIREBASE_*). Add `images.pexels.com` to Next image remotePatterns.

3. CREATE
`src/store/useAppStore.ts` (lang, layoutMode, screen state, profile, xp, level, stamps, badges, savedQuests, reorderCount, reduced-motion), the 3 i18n JSONs, `src/lib/motion/presets.ts` (shared springs/durations), base layout shells, and `docs/motion_coverage_matrix.md`.

CHECKPOINT: `npm run build` and `npm run check:i18n` pass. Ask me which GitHub ID/email to use before making any commit.
```

---

## [Step 2A] 로비, 카드 지갑, 가챠, 플로팅 메뉴

```text
Implement the bright "Headspace x Revolut" design (canvas #FAF7F2, sunlit glow #FFF3E0, lavender mist #F3F0FF, surface #FFFFFF with shadow 0 10px 28px rgba(30,41,59,0.07), ink #1E293B, muted #64748B) and S01 Lobby with Feature 1 and the floating menu.

- 7 Revolut-style cards: 01 #FF7A2F->#FF5E6C, 02 #2EC4B6->#1FA2A6, 03 #FF5E8E->#FF8A65, 04 #8B6DF6->#6366F1, 05 #3B9EFF->#2563EB, 06 #FFB703->#FB8500, 07 #C68B59->#8D5B4C. EMV metallic chip, contactless icon, glass badge, motion icon, dynamic light sheen following the pointer (on touch devices: follow the touch point / subtle idle sweep).
- Mobile portrait: overlapped stack (marginTop -52px), spring expand/collapse, drag-reorder with Framer `Reorder.Group`; `[Reset Order]` springs back to 01-07. Landscape: reorderable list. DESKTOP 3-COLUMN GRID: use `@dnd-kit/sortable` (Reorder.Group is 1D only) with the same spring feel and reset. Share one reorder logic hook across the 3 layouts.
- Hover Glow/Elevation, Scale Down on tap, Floating idle motion on the hero card, Ripple on buttons.
- FLOATING MENU: draggable anywhere, snaps to the nearest left/right edge with a spring. Distinguish tap vs drag with a movement threshold (6px). Contents: Language toggle (EN/KO/JA), Layout switch (auto/portrait/landscape/desktop), Stamp Passport, Badges, Animation Lab, Reset Order. Staggered spring expand/collapse.
- GACHA (Feature 1): clicking Card 01 or `[Gacha Spin]` opens a modal; fast momentum spin, delay = 45 + progress^3 * 260, spring-bounce winner reveal (stiffness 420, damping 22) with white burst + sparkles. The winner is one of categories 02-07; after the reveal, continue to the guest auth gate (if not logged in) or the timeframe screen via the state machine. Unlock the "Fate Seeker" badge.
- Top HUD: language toggle, XP bar + level (Count Up), Saved Pocket counter, Toast system, Badge Bounce.
- Quest gate: category cards 02-07 require a guest profile; otherwise route to S02.

CHECKPOINT: all 3 layouts render correctly; reorder works (portrait, landscape, desktop); reset works; tap-vs-drag works; EN/KO/JA toggle is instant with no overflow; reduced-motion degrades gracefully; `npm run build` and `check:i18n` pass; Playwright smoke test at 390x780, 760x450, 1160x760 passes.
```

---

## [Step 2B] S02 ~ S05 퀘스트 흐름

```text
Implement S02-S05 following the state machine (shared logic in hooks, presentation per layout).

- S02 Guest Auth & 3D MBTI Flip Cards: nickname input with horizontal Shake + inline message on empty/invalid; 4 flip cards (E/I, N/S, F/T, P/J) with CSS 3D preserve-3d / rotateY(180deg); Toast on save, then return to the previous step in the flow. Use Firebase Anonymous Auth when keys exist, localStorage when not.
- S03 Timeframe + Energy Battery Dial (Feature 2): 10-100% dial; animated SVG liquid wave rising in a circular gauge; morphing mood face via `motion.path` mouth curve; ambient pastel color shift by energy tier. 6 chips: AI's Choice (Breathing Halo), Friday, Saturday, Sunday, Weekend, Fri-Sun (3 Days). Chips use Scale Down + Ripple + Color Change.
- S04 AI Processing: warm cream Skeleton cards with Warm Shimmer sweep + spinning sun icon + progress hint text; friendly timeout/error state with retry.
- S05 Suggestions + Swipe Match (Feature 4): 2-3 cards per day; drag with `useMotionValue(x)` + `useTransform` (rotate -14..+14 deg, PASS/LIKE stamp opacity interpolation); right swipe saves to the Saved Pocket with bounce + Badge Bounce counter; button alternatives (Pass/Like) for accessibility and desktop mouse; `[Inspect Guide]` opens S06 with a Hero/Shared Element transition.
- Desktop: swipe deck centered with a side panel; landscape: split view (deck left, details right).

CHECKPOINT: the full flow from lobby to S05 works with mock data; Shake, flip, wave, morph, shimmer, swipe verified at 3 viewports; build + i18n check + Playwright flow test pass.
```

---

## [Step 2C] S06, 게이미피케이션, 이스터에그, Animation Lab

```text
Implement S06, gamification, and the Animation Lab.

- S06 Parallax Report: full-bleed photo header (typed `PhotoSource` interface; the real Pexels wiring is done through the photo API route), scroll-linked parallax, bottom gradient overlay, 3-step enjoyment guide, interactive prep checklist with check animation, Weekend Mood Tip; photographer credit + "Photos provided by Pexels" link slot.
- Tear-to-Start Ticket (Feature 3): perforated dotted slider with a scissors handle; >=92% tears the ticket; Rubber Stamp slam (scale 2.4->1, rotate -22->-6 deg, spring damping 16); Confetti (`canvas-confetti`); `+150 XP` Count Up with Floating Text; stamp saved to the Weekend Stamp Passport modal. Unlock "Weekend Pioneer" on the first tear.
- XP & LEVEL: XP bar in HUD, level thresholds, Level Up with Firework/particle burst + Count Up, Achievement popup.
- EASTER EGGS (Feature 5) with the Spring Reward Box Unboxing modal: (a) reorder the wallet 3+ times -> Neat Freak Organizer, (b) 5 rapid taps on the floating menu -> Curious Explorer, (c) Gacha spin -> Fate Seeker, (d) first ticket tear -> Weekend Pioneer.
- STAMP PASSPORT and BADGES screens with animated list add/remove, Accordion details, and a small Animated Chart (XP) with Count Up stats.
- ANIMATION LAB (`src/components/lab/`): every motion in `docs/motion_coverage_matrix.md` has an isolated test card with a Replay button; reachable from the floating menu.
- MOTION COVERAGE MATRIX: map each item in A2/A3 (Drag, Snap, Momentum, Bounce, Scale Up/Down, Pulse, Breathing, Rotate, Spinner, Flip, Fade, Blink, Color/Gradient Motion, Glow, Elevation, Floating, Slide/Drawer, Accordion, Reorder, Stack, Add/Remove/Sort, Toast, Badge Bounce, Shake, Progress, Skeleton, Shimmer, Count Up, Animated Chart, Spring, Confetti, Firework, Sparkles, Highlight, Spotlight, Ripple, Wobble, Tilt, Parallax, 3D Rotate, Morphing, Hero/Shared Element, Liquid, Glass, XP Gain, Achievement, Level Up, Reward Box) to the screen/component where it is used. Anything unmapped must be implemented in the Lab or a screen. Include optional ambient Sparkle/Snow/Rain particles that are off by default.

CHECKPOINT: the Lab covers 100% of the matrix; all features work in 3 layouts; reduced-motion verified; build/i18n/Playwright pass.
```

---

## [Step 3] Gemini, Pexels, Firebase, QA, 배포 준비

```text
Wire up the real integrations and prepare for deployment.

1. GEMINI: `src/app/api/quest/route.ts` accepts `{ category, mbti, energy, timeframe, lang }`, validates input with `zod`, calls Gemini (`@google/genai`, model from `GEMINI_MODEL`, key from `GEMINI_API_KEY`, server-only) with JSON-schema structured output, and returns 2-3 suggestions per day (title, duration, budget, vibeScore, 3 steps, checklist, moodTip, photoQuery), localized to `lang`. Validate the model response with zod; on failure/timeout/no key, fall back to curated mock data. Add simple per-IP rate limiting.
2. PEXELS (primary photo source): create `src/app/api/photo/route.ts` that takes `query` and optional `orientation` (portrait | landscape), calls `https://api.pexels.com/v1/search` server-side with the `Authorization: PEXELS_API_KEY` header (key never exposed to the client), requests ~10 results, picks one deterministically, and returns `{ url, avgColor, alt, photographerName, photographerUrl, pexelsUrl }`.
   - The parallax header uses `avgColor` as a blur-up placeholder, then fades the image in.
   - Show the photographer credit and a prominent "Photos provided by Pexels" link in S06.
   - Do not re-host or replicate Pexels content; use the URLs returned by the API with `next/image` (remotePatterns `images.pexels.com`).
   - Cache by keyword + orientation (server memory with TTL + localStorage); when the limit is reached or the key is missing, return the gradient + icon placeholder without errors.
   - Gemini's `photoQuery` is a short English search phrase regardless of UI language.
3. FIREBASE: `src/lib/firebase.ts` (NEXT_PUBLIC_FIREBASE_*), Anonymous Auth, Firestore persistence for profile, XP/level, stamps, badges, saved quests, with localStorage fallback (the app must work fully without keys). Add `firestore.rules` restricting each user to their own document.
4. PWA: finalize the manifest, icons, offline fallback page, install prompt UX; verify "Add to Home Screen".
5. QA: run `npm run build`, ESLint, TypeScript, `check:i18n`, and Playwright at 390x780 / 760x450 / 1160x760 covering the full flow. Verify the `03` QA checklist item by item. With PEXELS_API_KEY unset, the S06 header falls back to the placeholder with no console errors.
6. DEPLOY: add `README.md` with env setup and Vercel steps (env vars, Pexels API key and attribution requirement, Firebase setup). Prepare for Vercel deployment.
7. Ask me for the commit ID/email before any commit.
```

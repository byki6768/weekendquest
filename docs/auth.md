# Accounts, login and My Page

## Screen order
`lobby` (visitor preview) -> `login` -> (guest) `guestSetup` (nickname + MBTI) -> `lobby`.
Tapping a card, the gacha, the pocket, levels or My Page without an account leads to `login` (`navigate` / `openModal` / `useQuestFlow.begin` guard). Visitors may only see `lobby` and the auth screens (`AUTH_SCREENS`: login, signup, signupEmail, signupPhone, guestSetup).
`login` layout: "Continue with Google", then "Enter as guest" right below it, then email / mobile number + password, then "first time? sign up" (`signup` chooser -> `signupEmail` | `signupPhone` -> lobby).
`mypage` is reachable from the user button in the HUD and from the floating menu.

## Rules
- Login methods: Google (the verified Gmail is the ID), email + password, mobile number + password, guest nickname.
- No email verification, no SMS. The email / number is only an ID.
- Mobile-number ID = `+<country code><national digits>`; spaces, dashes, dots, brackets and a leading trunk 0 are ignored (`src/lib/identity.ts`).
- Guest: nickname required (<= 12 chars), unique case-insensitively, data deleted 72 hours after it was created. Using a living nickname again resumes it (that is the nickname-as-ID rule).
- Members: data (account, progress snapshot, last 30 searches) kept 100 days after the last login (sliding), then deleted by `/api/cron/cleanup` (daily on Vercel) and opportunistically on login.
- Passwords: scrypt hashes only. My Page shows them masked and lets the user change them (current password required). A hashed password can not be shown in clear text by design.
- Search history is recorded when AI / curated suggestions are produced and can be re-opened from My Page.

## Backend: Firebase only
Firebase is the one external backend for this app: **Firestore** stores accounts / progress / search history (kept 100 days for members, 72 hours for guests) and **Firebase Authentication** runs the Google popup. The app has its own account logic (email / mobile number / guest nickname + password, no verification, no SMS), which Firebase's built-in email/phone sign-in does not allow, so only Google uses Firebase Auth; everything else is checked by the app's own routes against Firestore.
Supabase was evaluated and put on hold for a later app (the first commit contains a ready Supabase store and SQL migration).

## Architecture
- `src/lib/server/store/` has a `DataStore` interface with a Firestore implementation (when the Firebase Admin key is set) and a local JSON file implementation (default; `.data/`, or `WQ_DATA_DIR`).
- Firestore is only reached from the server (Admin SDK, service account). `firestore.rules` denies all direct browser access.
- Session = HMAC-signed httpOnly cookie `wq_session` (`SESSION_SECRET`).
- Google: `src/lib/firebase.ts` opens the Firebase popup and gets an ID token; `/api/auth/google` verifies it with the Admin SDK (signature, audience, `google.com` provider, verified email) and uses that Gmail as the ID. Without the `NEXT_PUBLIC_FIREBASE_*` values localhost shows a demo Google field (disabled elsewhere).
- Progress sync: `AccountSync` merges the server snapshot on start and pushes changes (debounced) to `/api/me/sync`.
- Expired accounts are removed by `/api/cron/cleanup` (daily via `vercel.json`) and opportunistically on login.

## Setup
Follow `docs/setup_guide.md` (Firebase, Google sign-in, Gemini, Pexels, secrets, Vercel). `npm run check:setup` shows what is configured and whether Firestore is reachable.
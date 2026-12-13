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

## Why Supabase only (no Firebase)
Firebase and Supabase both offer "an auth service plus a database", so using both is redundant. Here the app has its own account logic (email / mobile number / guest nickname with password, no verification, no SMS), which neither service's built-in auth supports as-is. The only thing an external identity provider is needed for is the Google button, and that needs only a Google OAuth client ID, not a Firebase project. So the stack is:
- **Supabase** (Postgres) = the single backend: accounts, progress snapshot, search history, 100-day retention.
- **Google Identity Services** = the Google popup (free, one client ID).
- **Vercel** = hosting.

## Architecture
- `src/lib/server/store/` has a `DataStore` interface with a Supabase REST implementation (when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set) and a local JSON file implementation (default; `.data/`, or `WQ_DATA_DIR`).
- Session = HMAC-signed httpOnly cookie `wq_session` (`SESSION_SECRET`).
- Google: `src/lib/googleSignIn.ts` opens the popup and gets an access token; `/api/auth/google` asks Google's `tokeninfo` endpoint, requires `aud` = our client ID and a verified email, and uses that Gmail as the ID. Without `NEXT_PUBLIC_GOOGLE_CLIENT_ID` localhost shows a demo Google field (disabled elsewhere).
- Progress sync: `AccountSync` merges the server snapshot on start and pushes changes (debounced) to `/api/me/sync`.

## Setup checklist (external services, after local review)
Run `npm run check:setup` at any time to see what is configured and whether the Supabase tables exist.
1. **Supabase**: create a project, open SQL Editor and run `supabase/migrations/0001_accounts.sql`, then copy Project URL -> `SUPABASE_URL` and the `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY` (server only, never `NEXT_PUBLIC_`).
2. **Google**: Google Cloud Console -> APIs & Services -> OAuth consent screen (External, add the app name and your email), then Credentials -> Create OAuth client ID -> Web application. Authorized JavaScript origins: `http://localhost:3000` and the Vercel domain. Copy the client ID -> `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
3. **Secrets**: `SESSION_SECRET` (32+ random chars) and `CRON_SECRET` (random).
4. **Vercel**: add all of the above as environment variables; `vercel.json` already schedules the daily cleanup cron.

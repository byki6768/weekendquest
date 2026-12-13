// Prints which external services are configured and, when Supabase is set, whether the tables exist.
// Usage: npm run check:setup   (reads .env.local automatically)
const env = process.env;
const set = (name) => Boolean(env[name] && env[name].trim());
const rows = [
  ["SESSION_SECRET (login cookie)", set("SESSION_SECRET") && env.SESSION_SECRET.length >= 16],
  ["NEXT_PUBLIC_GOOGLE_CLIENT_ID (Sign in with Google)", set("NEXT_PUBLIC_GOOGLE_CLIENT_ID")],
  ["SUPABASE_URL", set("SUPABASE_URL")],
  ["SUPABASE_SERVICE_ROLE_KEY", set("SUPABASE_SERVICE_ROLE_KEY")],
  ["CRON_SECRET (cleanup job)", set("CRON_SECRET")],
  ["GEMINI_API_KEY (optional)", set("GEMINI_API_KEY")],
  ["PEXELS_API_KEY (optional)", set("PEXELS_API_KEY")],
];
for (const [name, ok] of rows) console.log(`${ok ? "OK     " : "missing"}  ${name}`);

if (set("SUPABASE_URL") && set("SUPABASE_SERVICE_ROLE_KEY")) {
  const base = env.SUPABASE_URL.replace(/\/$/, "");
  for (const table of ["wq_accounts", "wq_snapshots", "wq_searches"]) {
    try {
      const response = await fetch(`${base}/rest/v1/${table}?select=*&limit=1`, {
        headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
      });
      console.log(`${response.ok ? "OK     " : "FAILED "}  Supabase table ${table} (HTTP ${response.status})${response.ok ? "" : " - run supabase/migrations/0001_accounts.sql"}`);
    } catch (error) {
      console.log(`FAILED   Supabase table ${table}: ${error.message}`);
    }
  }
} else {
  console.log("\nSupabase is not configured: accounts are kept in a local file (.data/) instead.");
}
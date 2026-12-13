// Prints which external services are configured and, when the Firebase Admin key is set, talks to Firestore.
// Usage: npm run check:setup   (reads .env.local automatically)
const env = process.env;
const set = (name) => Boolean(env[name] && env[name].trim());
const adminSet = set("FIREBASE_SERVICE_ACCOUNT_JSON") || (set("FIREBASE_PROJECT_ID") && set("FIREBASE_CLIENT_EMAIL") && set("FIREBASE_PRIVATE_KEY"));
const webSet = ["API_KEY", "AUTH_DOMAIN", "PROJECT_ID", "APP_ID"].every((key) => set(`NEXT_PUBLIC_FIREBASE_${key}`));
const rows = [
  ["SESSION_SECRET (login cookie, 16+ chars)", set("SESSION_SECRET") && env.SESSION_SECRET.length >= 16],
  ["Firebase web config (NEXT_PUBLIC_FIREBASE_*)  -> Google button", webSet],
  ["Firebase Admin key (FIREBASE_*)                -> Firestore + Google check", adminSet],
  ["CRON_SECRET (daily cleanup job)", set("CRON_SECRET")],
  ["GEMINI_API_KEY (optional, AI suggestions)", set("GEMINI_API_KEY")],
  ["UNSPLASH_ACCESS_KEY (optional, photos)", set("UNSPLASH_ACCESS_KEY")],
];
for (const [name, ok] of rows) console.log(`${ok ? "OK     " : "missing"}  ${name}`);

if (adminSet) {
  try {
    const { cert, initializeApp } = await import("firebase-admin/app");
    const { getFirestore } = await import("firebase-admin/firestore");
    const raw = set("FIREBASE_SERVICE_ACCOUNT_JSON") ? JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON) : null;
    const credentials = raw
      ? { projectId: raw.project_id, clientEmail: raw.client_email, privateKey: raw.private_key }
      : { projectId: env.FIREBASE_PROJECT_ID, clientEmail: env.FIREBASE_CLIENT_EMAIL, privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n") };
    const app = initializeApp({ credential: cert(credentials), projectId: credentials.projectId });
    await getFirestore(app).collection("wq_accounts").limit(1).get();
    console.log("OK       Firestore reachable (database exists and the service account may use it)");
  } catch (error) {
    console.log(`FAILED   Firestore: ${error.message}`);
    console.log("         -> Firebase console -> Build -> Firestore Database -> Create database (production mode).");
  }
} else {
  console.log("\nFirebase Admin is not configured: accounts are kept in a local file (.data/) instead.");
}
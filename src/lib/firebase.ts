/**
 * Firebase (browser): only "Sign in with Google". Accounts, progress and history live in Firestore and are reached
 * through the app's own /api routes. Without the NEXT_PUBLIC_FIREBASE_* values the Google button runs in a
 * localhost-only demo mode.
 */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

export class GoogleSignInError extends Error {
  constructor(readonly code: "cancelled" | "failed") {
    super(code);
  }
}

/** Opens the Google popup and returns a Firebase ID token for the server to verify. */
export async function getGoogleIdToken(): Promise<string> {
  try {
    const [{ initializeApp, getApps, getApp }, { getAuth, GoogleAuthProvider, signInWithPopup, signOut }] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
    ]);
    const app = getApps().length ? getApp() : initializeApp(config);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const credential = await signInWithPopup(auth, provider);
    const token = await credential.user.getIdToken();
    // The app keeps its own session cookie; the Firebase session is not needed afterwards.
    await signOut(auth).catch(() => undefined);
    return token;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    throw new GoogleSignInError(code.includes("popup-closed") || code.includes("cancelled") ? "cancelled" : "failed");
  }
}
/**
 * "Sign in with Google" through Google Identity Services (no Firebase needed). It opens Google's popup, returns an
 * access token for the signed-in Google account, and the server verifies it (audience + verified email).
 * Needs only NEXT_PUBLIC_GOOGLE_CLIENT_ID; without it the Google button runs in a localhost-only demo mode.
 */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export function isGoogleConfigured(): boolean {
  return Boolean(CLIENT_ID);
}

export class GoogleSignInError extends Error {
  constructor(readonly code: "cancelled" | "failed") {
    super(code);
  }
}

interface TokenResponse {
  access_token?: string;
  error?: string;
}

interface TokenClient {
  requestAccessToken: (overrides?: { prompt?: string }) => void;
}

interface GoogleAccounts {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: TokenResponse) => void;
        error_callback?: (error: { type?: string }) => void;
      }) => TokenClient;
    };
  };
}

let scriptPromise: Promise<GoogleAccounts> | null = null;

function loadScript(): Promise<GoogleAccounts> {
  scriptPromise ??= new Promise<GoogleAccounts>((resolve, reject) => {
    const existing = (window as unknown as { google?: GoogleAccounts }).google;
    if (existing?.accounts?.oauth2) return resolve(existing);
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve((window as unknown as { google: GoogleAccounts }).google);
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("script"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Opens the Google account chooser and resolves with an access token for the chosen account. */
export async function getGoogleAccessToken(): Promise<string> {
  if (!CLIENT_ID) throw new GoogleSignInError("failed");
  let google: GoogleAccounts;
  try {
    google = await loadScript();
  } catch {
    throw new GoogleSignInError("failed");
  }
  return new Promise<string>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: "openid email",
      callback: (response) =>
        response.access_token ? resolve(response.access_token) : reject(new GoogleSignInError("failed")),
      error_callback: (error) =>
        reject(new GoogleSignInError(error.type === "popup_closed" || error.type === "popup_failed_to_open" ? "cancelled" : "failed")),
    });
    client.requestAccessToken({ prompt: "select_account" });
  });
}
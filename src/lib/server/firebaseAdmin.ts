import { cert, getApps, initializeApp, type App } from "firebase-admin/app";

/**
 * Server-side Firebase (Admin SDK): Firestore for accounts / progress / history and ID-token checks for Google login.
 * Credentials come from a service account, either as one JSON variable or as three separate variables.
 */
function readCredentials(): { projectId: string; clientEmail: string; privateKey: string } | null {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    try {
      const parsed = JSON.parse(json) as { project_id?: string; client_email?: string; private_key?: string };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return { projectId: parsed.project_id, clientEmail: parsed.client_email, privateKey: parsed.private_key };
      }
    } catch {
      return null;
    }
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    // Hosting dashboards store the key on one line with literal "\n" sequences.
    return { projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, "\n") };
  }
  return null;
}

export function isAdminConfigured(): boolean {
  return readCredentials() !== null;
}

export function getAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const credentials = readCredentials();
  if (!credentials) throw new Error("Firebase Admin is not configured");
  return initializeApp({ credential: cert(credentials), projectId: credentials.projectId });
}
import { z } from "zod";
import { MAX_PASSWORD, MIN_PASSWORD, formatPhone, normalizeEmail, normalizePhone } from "@/lib/identity";

/** Body of /api/auth/signup and /api/auth/login: an email or a mobile number, plus a password. */
export const credentialsSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("email"),
    email: z.string().max(254),
    password: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
  }),
  z.object({
    method: z.literal("phone"),
    countryCode: z.string().max(6),
    phone: z.string().max(24),
    password: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
  }),
]);

export type Credentials = z.infer<typeof credentialsSchema>;

export interface ResolvedId {
  kind: "email" | "phone";
  loginId: string;
  display: string;
}

/** Normalises the typed ID so "010-1234-5678", "10 1234 5678" and "1012345678" are the same account. */
export function resolveId(credentials: Credentials): ResolvedId | null {
  if (credentials.method === "email") {
    const email = normalizeEmail(credentials.email);
    return email ? { kind: "email", loginId: email, display: email } : null;
  }
  const phone = normalizePhone(credentials.countryCode, credentials.phone);
  return phone ? { kind: "phone", loginId: phone, display: formatPhone(credentials.countryCode, credentials.phone) } : null;
}

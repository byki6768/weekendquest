/**
 * Identity helpers shared by the client forms and the server routes, so both sides apply exactly the same rules.
 * Accounts are keyed by (kind, loginId): the email, the E.164-style phone number or the guest nickname.
 * There is no email / SMS verification anywhere: an email or phone number is only an ID.
 */

export type AccountKind = "google" | "email" | "phone" | "guest";

export const GUEST_RETENTION_HOURS = 72;
export const MEMBER_RETENTION_DAYS = 100;
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 64;
export const MAX_NICKNAME = 12;
export const DEFAULT_COUNTRY_CODE = "82";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(input: string): string | null {
  const value = input.trim().toLowerCase();
  return value.length <= 254 && EMAIL_PATTERN.test(value) ? value : null;
}

/** "+82", "82", "0082" -> "82". Returns null when the result is not 1-4 digits. */
export function normalizeCountryCode(input: string): string | null {
  const digits = input.replace(/\D/g, "").replace(/^00/, "");
  return /^[1-9]\d{0,3}$/.test(digits) ? digits : null;
}

/**
 * Phone ID = "+" + country code + national number. Spaces, dashes, dots and parentheses are ignored,
 * and a leading trunk zero ("010-1234-5678") is dropped, so every way of typing the same number gives the same ID.
 */
export function normalizePhone(countryCode: string, national: string): string | null {
  const cc = normalizeCountryCode(countryCode);
  if (!cc) return null;
  const digits = national.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length < 6 || digits.length > 12) return null;
  return `+${cc}${digits}`;
}

/** "+821012345678" with a known country code -> "+82 10 1234 5678" for display. */
export function formatPhone(countryCode: string, national: string): string {
  const cc = normalizeCountryCode(countryCode) ?? countryCode;
  const digits = national.replace(/\D/g, "").replace(/^0+/, "");
  const grouped = digits.replace(/^(\d{2})(\d{3,4})(\d{4})$/, "$1 $2 $3");
  return `+${cc} ${grouped}`;
}

export type PasswordProblem = "short" | "long" | null;

export function checkPassword(password: string): PasswordProblem {
  if (password.length < MIN_PASSWORD) return "short";
  if (password.length > MAX_PASSWORD) return "long";
  return null;
}

/** 0..4 for the strength meter: length plus character variety. */
export function passwordStrength(password: string): number {
  if (password.length === 0) return 0;
  let score = 0;
  if (password.length >= MIN_PASSWORD) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  else if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 0.5;
  return Math.min(4, Math.floor(score));
}

export function normalizeNickname(input: string): string | null {
  const value = input.normalize("NFC").trim().replace(/\s+/g, " ");
  return value.length >= 1 && value.length <= MAX_NICKNAME ? value : null;
}

/** Guest nicknames are unique case-insensitively. */
export function guestLoginId(nickname: string): string {
  return nickname.toLocaleLowerCase();
}

/** Short, non-sensitive label for a signed-in account, e.g. "ab***@gmail.com" for the compact HUD. */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 2)}${name.length > 2 ? "***" : ""}@${domain}`;
}

export interface SessionInfo {
  kind: AccountKind;
  /** Account id (opaque). */
  id: string;
  /** What the user typed as ID: email, phone number or nickname. */
  label: string;
  /** When the stored data will be deleted unless the user comes back (ISO). */
  expiresAt: string;
}

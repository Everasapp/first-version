/** Lightweight email validation for onboarding / newsletter signup. */

const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  if (email.length < 5 || email.length > 254) return false;
  return EMAIL_RE.test(email);
}

export function validateEmail(raw: string): string | null {
  if (!normalizeEmail(raw)) return "Inserisci la tua email.";
  if (!isValidEmail(raw)) return "Inserisci un’email valida.";
  return null;
}

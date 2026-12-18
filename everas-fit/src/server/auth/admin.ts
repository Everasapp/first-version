import { normalizeEmail } from "@/src/lib/email";
import { json } from "@/src/server/auth/http";
import {
  type AuthUser,
  readSessionToken,
  requireAuthSecret,
  resolveSession,
} from "@/src/server/auth/session";

/**
 * Require an authenticated session whose email matches ADMIN_LOGIN_EMAIL.
 * Returns the admin user or a ready-made error Response.
 */
export async function requireAdmin(
  request: Request,
  env: CloudflareEnv,
): Promise<{ user: AuthUser } | Response> {
  if (env.ADMIN_LOGIN_ENABLED !== "1") {
    return json({ ok: false, error: "Area admin non disponibile." }, 404);
  }

  const adminEmail = env.ADMIN_LOGIN_EMAIL?.trim()
    ? normalizeEmail(env.ADMIN_LOGIN_EMAIL)
    : "";
  if (!adminEmail || !env.LEADS_DB) {
    return json({ ok: false, error: "Admin non configurato." }, 503);
  }

  const pepper = requireAuthSecret(env);
  if (!pepper) {
    return json({ ok: false, error: "Autenticazione non configurata." }, 503);
  }

  const session = await resolveSession(
    env.LEADS_DB,
    readSessionToken(request),
    pepper,
  );
  if (!session) {
    return json({ ok: false, error: "Accesso richiesto." }, 401);
  }

  if (normalizeEmail(session.user.email) !== adminEmail) {
    return json({ ok: false, error: "Non autorizzata." }, 403);
  }

  return { user: session.user };
}

export function isAdminResult(
  value: { user: AuthUser } | Response,
): value is { user: AuthUser } {
  return !(value instanceof Response);
}

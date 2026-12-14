import { hashWithPepper, randomToken } from "./crypto";

type D1 = CloudflareEnv["LEADS_DB"];

export const SESSION_COOKIE = "everasfit_session";
export const SESSION_DAYS = 30;

export type AuthUser = {
  id: string;
  email: string;
  emailVerifiedAt: string;
};

export type SessionRow = {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
};

export function sessionCookieOptions(token: string, maxAgeSec: number): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  return parts.join("; ");
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function readSessionToken(request: Request): string | null {
  const raw = request.headers.get("cookie") || "";
  const match = raw.match(/(?:^|;\s*)everasfit_session=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export async function createSession(
  db: D1,
  userId: string,
  pepper: string,
  userAgent: string | null,
): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken(32);
  const tokenHash = await hashWithPepper(token, pepper);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, last_seen_at, user_agent)
       VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6)`,
    )
    .bind(
      id,
      userId,
      tokenHash,
      expires.toISOString(),
      now.toISOString(),
      userAgent?.slice(0, 240) ?? null,
    )
    .run();
  return { token, expiresAt: expires.toISOString() };
}

export async function revokeSession(db: D1, token: string, pepper: string): Promise<void> {
  const tokenHash = await hashWithPepper(token, pepper);
  await db
    .prepare(
      `UPDATE sessions SET revoked_at = ?1 WHERE token_hash = ?2 AND revoked_at IS NULL`,
    )
    .bind(new Date().toISOString(), tokenHash)
    .run();
}

export async function revokeAllUserSessions(db: D1, userId: string): Promise<void> {
  await db
    .prepare(
      `UPDATE sessions SET revoked_at = ?1 WHERE user_id = ?2 AND revoked_at IS NULL`,
    )
    .bind(new Date().toISOString(), userId)
    .run();
}

export async function resolveSession(
  db: D1,
  token: string | null,
  pepper: string,
): Promise<{ user: AuthUser; sessionId: string } | null> {
  if (!token) return null;
  const tokenHash = await hashWithPepper(token, pepper);
  const row = await db
    .prepare(
      `SELECT s.id as session_id, s.expires_at, s.revoked_at,
              u.id as user_id, u.email, u.email_verified_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?1
       LIMIT 1`,
    )
    .bind(tokenHash)
    .first<{
      session_id: string;
      expires_at: string;
      revoked_at: string | null;
      user_id: string;
      email: string;
      email_verified_at: string;
    }>();

  if (!row || row.revoked_at) return null;
  if (Date.parse(row.expires_at) <= Date.now()) return null;

  await db
    .prepare(`UPDATE sessions SET last_seen_at = ?1 WHERE id = ?2`)
    .bind(new Date().toISOString(), row.session_id)
    .run();

  return {
    sessionId: row.session_id,
    user: {
      id: row.user_id,
      email: row.email,
      emailVerifiedAt: row.email_verified_at,
    },
  };
}

export function requireAuthSecret(env: CloudflareEnv): string | null {
  const secret = env.AUTH_SECRET?.trim();
  return secret && secret.length >= 24 ? secret : null;
}

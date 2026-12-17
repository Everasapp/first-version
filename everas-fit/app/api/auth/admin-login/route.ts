import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidEmail, normalizeEmail } from "@/src/lib/email";
import { hashWithPepper, timingSafeEqual } from "@/src/server/auth/crypto";
import { clientIp, json } from "@/src/server/auth/http";
import { hitRateLimit } from "@/src/server/auth/rateLimit";
import {
  SESSION_DAYS,
  createSession,
  requireAuthSecret,
  sessionCookieOptions,
} from "@/src/server/auth/session";
import { ensureUserSyncRow } from "@/src/server/sync/store";

type Body = {
  email?: unknown;
  password?: unknown;
};

/**
 * Single-operator test login (email + password).
 * Disabled unless ADMIN_LOGIN_ENABLED=1 and secrets are set.
 * Does not replace OTP for normal users.
 */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }

  const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!isValidEmail(email) || !password) {
    return json({ ok: false, error: "Email o password non validi." }, 400);
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.ADMIN_LOGIN_ENABLED !== "1") {
      return json({ ok: false, error: "Login admin non disponibile." }, 404);
    }

    const pepper = requireAuthSecret(env);
    const adminEmail = env.ADMIN_LOGIN_EMAIL?.trim()
      ? normalizeEmail(env.ADMIN_LOGIN_EMAIL)
      : "";
    const adminPassword = env.ADMIN_LOGIN_PASSWORD ?? "";
    if (!pepper || !env.LEADS_DB || !adminEmail || !adminPassword) {
      return json({ ok: false, error: "Autenticazione admin non configurata." }, 503);
    }

    const ip = clientIp(request);
    const limit = await hitRateLimit(
      env.LEADS_DB,
      `admin-login:ip:${ip}`,
      20,
      60 * 60 * 1000,
    );
    if (!limit.allowed) {
      return json({ ok: false, error: "Troppi tentativi. Riprova più tardi." }, 429);
    }

    const emailOk = timingSafeEqual(
      await hashWithPepper(email, pepper),
      await hashWithPepper(adminEmail, pepper),
    );
    const passwordOk = timingSafeEqual(
      await hashWithPepper(password, pepper),
      await hashWithPepper(adminPassword, pepper),
    );
    if (!emailOk || !passwordOk) {
      return json({ ok: false, error: "Credenziali non corrette." }, 401);
    }

    const now = new Date().toISOString();
    let user = await env.LEADS_DB.prepare(
      `SELECT id, email, email_verified_at FROM users WHERE email = ?1`,
    )
      .bind(email)
      .first<{ id: string; email: string; email_verified_at: string }>();

    if (!user) {
      const id = crypto.randomUUID();
      await env.LEADS_DB.prepare(
        `INSERT INTO users (id, email, email_verified_at, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?3, ?3)`,
      )
        .bind(id, email, now)
        .run();
      user = { id, email, email_verified_at: now };
      await ensureUserSyncRow(env.LEADS_DB, id);
    } else {
      await env.LEADS_DB.prepare(
        `UPDATE users SET email_verified_at = ?1, updated_at = ?1 WHERE id = ?2`,
      )
        .bind(now, user.id)
        .run();
    }

    const session = await createSession(
      env.LEADS_DB,
      user.id,
      pepper,
      request.headers.get("user-agent"),
    );

    return json(
      {
        ok: true,
        user: {
          id: user.id,
          email: user.email,
          emailVerifiedAt: user.email_verified_at || now,
        },
      },
      200,
      {
        "Set-Cookie": sessionCookieOptions(
          session.token,
          SESSION_DAYS * 24 * 60 * 60,
        ),
      },
    );
  } catch (err) {
    console.error("admin_login_failed", err);
    return json({ ok: false, error: "Accesso non riuscito." }, 500);
  }
}

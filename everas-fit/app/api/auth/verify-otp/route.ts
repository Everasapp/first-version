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
  code?: unknown;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }

  const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
    return json({ ok: false, error: "Email o codice non validi." }, 400);
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const pepper = requireAuthSecret(env);
    if (!pepper || !env.LEADS_DB) {
      return json({ ok: false, error: "Autenticazione non configurata." }, 503);
    }

    const ip = clientIp(request);
    const limit = await hitRateLimit(
      env.LEADS_DB,
      `otp-verify:ip:${ip}`,
      30,
      60 * 60 * 1000,
    );
    if (!limit.allowed) {
      return json({ ok: false, error: "Troppi tentativi. Riprova più tardi." }, 429);
    }

    const otp = await env.LEADS_DB.prepare(
      `SELECT id, code_hash, expires_at, attempts, consumed_at
       FROM auth_otps
       WHERE email = ?1 AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
    )
      .bind(email)
      .first<{
        id: string;
        code_hash: string;
        expires_at: string;
        attempts: number;
        consumed_at: string | null;
      }>();

    if (!otp) {
      return json({ ok: false, error: "Codice non trovato. Richiedine uno nuovo." }, 400);
    }
    if (Date.parse(otp.expires_at) <= Date.now()) {
      return json({ ok: false, error: "Codice scaduto. Richiedine uno nuovo." }, 400);
    }
    if (otp.attempts >= 5) {
      return json({ ok: false, error: "Troppi tentativi. Richiedi un nuovo codice." }, 400);
    }

    const codeHash = await hashWithPepper(code, pepper);
    if (!timingSafeEqual(codeHash, otp.code_hash)) {
      await env.LEADS_DB.prepare(
        `UPDATE auth_otps SET attempts = attempts + 1 WHERE id = ?1`,
      )
        .bind(otp.id)
        .run();
      return json({ ok: false, error: "Codice non corretto." }, 401);
    }

    const now = new Date().toISOString();
    await env.LEADS_DB.prepare(
      `UPDATE auth_otps SET consumed_at = ?1 WHERE id = ?2`,
    )
      .bind(now, otp.id)
      .run();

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
    console.error("verify_otp_failed", err);
    return json({ ok: false, error: "Verifica non riuscita." }, 500);
  }
}

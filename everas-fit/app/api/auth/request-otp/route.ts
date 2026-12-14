import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidEmail, normalizeEmail } from "@/src/lib/email";
import { hashWithPepper, randomOtpCode } from "@/src/server/auth/crypto";
import { sendOtpEmail } from "@/src/server/auth/email";
import { clientIp, json } from "@/src/server/auth/http";
import { hitRateLimit } from "@/src/server/auth/rateLimit";
import { requireAuthSecret } from "@/src/server/auth/session";

type Body = {
  email?: unknown;
  purpose?: unknown;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }

  const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
  if (!isValidEmail(email)) {
    return json({ ok: false, error: "Email non valida." }, 400);
  }
  const purpose =
    body.purpose === "link_local" || body.purpose === "login"
      ? body.purpose
      : "login";

  try {
    const { env } = await getCloudflareContext({ async: true });
    const pepper = requireAuthSecret(env);
    if (!pepper || !env.LEADS_DB) {
      return json(
        {
          ok: false,
          error:
            "Autenticazione non configurata. Manca AUTH_SECRET sul Worker.",
        },
        503,
      );
    }

    const ip = clientIp(request);
    const emailLimit = await hitRateLimit(
      env.LEADS_DB,
      `otp:email:${email}`,
      5,
      60 * 60 * 1000,
    );
    const ipLimit = await hitRateLimit(
      env.LEADS_DB,
      `otp:ip:${ip}`,
      20,
      60 * 60 * 1000,
    );
    if (!emailLimit.allowed || !ipLimit.allowed) {
      return json(
        { ok: false, error: "Troppe richieste. Riprova tra qualche minuto." },
        429,
      );
    }

    const code = randomOtpCode();
    const codeHash = await hashWithPepper(code, pepper);
    const now = new Date();
    const expires = new Date(now.getTime() + 10 * 60 * 1000);

    await env.LEADS_DB.prepare(
      `INSERT INTO auth_otps (id, email, code_hash, purpose, expires_at, attempts, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)`,
    )
      .bind(
        crypto.randomUUID(),
        email,
        codeHash,
        purpose,
        expires.toISOString(),
        now.toISOString(),
      )
      .run();

    const sent = await sendOtpEmail({
      apiKey: env.RESEND_API_KEY,
      from: env.EMAIL_FROM,
      to: email,
      code,
    });

    if (!sent.ok) {
      return json(
        {
          ok: false,
          error: sent.error,
          needsResendKey: Boolean(sent.missingConfig),
        },
        sent.missingConfig ? 503 : 502,
      );
    }

    return json({
      ok: true,
      email,
      expiresInSec: 600,
      message: "Ti abbiamo inviato un codice a 6 cifre.",
    });
  } catch (err) {
    console.error("request_otp_failed", err);
    return json({ ok: false, error: "Richiesta non riuscita." }, 500);
  }
}

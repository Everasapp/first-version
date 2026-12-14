import { getCloudflareContext } from "@opennextjs/cloudflare";
import { json } from "@/src/server/auth/http";
import {
  clearSessionCookie,
  readSessionToken,
  requireAuthSecret,
  resolveSession,
  revokeAllUserSessions,
} from "@/src/server/auth/session";

type Body = { confirm?: unknown };

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }
  if (body.confirm !== "DELETE") {
    return json(
      { ok: false, error: "Conferma eliminazione con confirm=DELETE." },
      400,
    );
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const pepper = requireAuthSecret(env);
    if (!pepper || !env.LEADS_DB) {
      return json({ ok: false, error: "Non configurato." }, 503);
    }
    const session = await resolveSession(
      env.LEADS_DB,
      readSessionToken(request),
      pepper,
    );
    if (!session) return json({ ok: false, error: "Non autenticata." }, 401);

    const userId = session.user.id;
    await revokeAllUserSessions(env.LEADS_DB, userId);
    await env.LEADS_DB.prepare(`DELETE FROM push_subscriptions WHERE user_id = ?1`)
      .bind(userId)
      .run();
    await env.LEADS_DB.prepare(`DELETE FROM user_sync WHERE user_id = ?1`)
      .bind(userId)
      .run();
    await env.LEADS_DB.prepare(`DELETE FROM users WHERE id = ?1`).bind(userId).run();

    return json(
      { ok: true },
      200,
      { "Set-Cookie": clearSessionCookie() },
    );
  } catch (err) {
    console.error("delete_account_failed", err);
    return json({ ok: false, error: "Eliminazione non riuscita." }, 500);
  }
}

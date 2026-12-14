import { getCloudflareContext } from "@opennextjs/cloudflare";
import { json } from "@/src/server/auth/http";
import {
  readSessionToken,
  requireAuthSecret,
  resolveSession,
} from "@/src/server/auth/session";

export async function GET(request: Request) {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const pepper = requireAuthSecret(env);
    if (!pepper || !env.LEADS_DB) {
      return json({ ok: true, authenticated: false, user: null });
    }
    const session = await resolveSession(
      env.LEADS_DB,
      readSessionToken(request),
      pepper,
    );
    if (!session) {
      return json({ ok: true, authenticated: false, user: null });
    }
    return json({
      ok: true,
      authenticated: true,
      user: session.user,
    });
  } catch (err) {
    console.error("auth_me_failed", err);
    return json({ ok: false, error: "Sessione non disponibile." }, 500);
  }
}

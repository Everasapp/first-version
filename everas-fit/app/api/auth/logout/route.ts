import { getCloudflareContext } from "@opennextjs/cloudflare";
import { json } from "@/src/server/auth/http";
import {
  clearSessionCookie,
  readSessionToken,
  requireAuthSecret,
  revokeSession,
} from "@/src/server/auth/session";

export async function POST(request: Request) {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const pepper = requireAuthSecret(env);
    const token = readSessionToken(request);
    if (pepper && env.LEADS_DB && token) {
      await revokeSession(env.LEADS_DB, token, pepper);
    }
    return json(
      { ok: true },
      200,
      { "Set-Cookie": clearSessionCookie() },
    );
  } catch (err) {
    console.error("logout_failed", err);
    return json(
      { ok: true },
      200,
      { "Set-Cookie": clearSessionCookie() },
    );
  }
}

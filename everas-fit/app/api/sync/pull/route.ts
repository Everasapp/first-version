import { getCloudflareContext } from "@opennextjs/cloudflare";
import { json } from "@/src/server/auth/http";
import {
  readSessionToken,
  requireAuthSecret,
  resolveSession,
} from "@/src/server/auth/session";
import { ensureUserSyncRow, rowToEnvelope } from "@/src/server/sync/store";

export async function GET(request: Request) {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const pepper = requireAuthSecret(env);
    if (!pepper || !env.LEADS_DB) {
      return json({ ok: false, error: "Sync non configurata." }, 503);
    }
    const session = await resolveSession(
      env.LEADS_DB,
      readSessionToken(request),
      pepper,
    );
    if (!session) return json({ ok: false, error: "Non autenticata." }, 401);

    const row = await ensureUserSyncRow(env.LEADS_DB, session.user.id);
    return json({
      ok: true,
      user: session.user,
      data: rowToEnvelope(row),
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("sync_pull_failed", err);
    return json({ ok: false, error: "Pull non riuscito." }, 500);
  }
}

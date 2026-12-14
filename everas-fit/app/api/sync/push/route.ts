import { getCloudflareContext } from "@opennextjs/cloudflare";
import { json } from "@/src/server/auth/http";
import {
  readSessionToken,
  requireAuthSecret,
  resolveSession,
} from "@/src/server/auth/session";
import { mergeAndSaveSync } from "@/src/server/sync/store";
import type { SyncEnvelope } from "@/src/server/sync/types";

export async function POST(request: Request) {
  let body: SyncEnvelope;
  try {
    body = (await request.json()) as SyncEnvelope;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }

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

    const result = await mergeAndSaveSync(env.LEADS_DB, session.user.id, body);
    return json({
      ok: true,
      data: result.envelope,
      conflicts: result.conflicts,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("sync_push_failed", err);
    const message =
      err instanceof Error && err.message === "sync_payload_too_large"
        ? "Dati troppo grandi per la sincronizzazione."
        : "Push non riuscito.";
    return json({ ok: false, error: message }, 500);
  }
}

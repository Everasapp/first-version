import { getCloudflareContext } from "@opennextjs/cloudflare";
import { json } from "@/src/server/auth/http";
import {
  readSessionToken,
  requireAuthSecret,
  resolveSession,
} from "@/src/server/auth/session";
import { clearIncompleteWorkouts } from "@/src/server/sync/store";

type Body = { confirm?: unknown };

/**
 * Authenticated wipe of incomplete workouts + resume pointers in D1.
 * Complements local discardAllIncompleteWorkouts (merge-based push cannot delete).
 */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }
  if (body.confirm !== "CLEAR_INCOMPLETE") {
    return json(
      { ok: false, error: "Conferma eliminazione con confirm=CLEAR_INCOMPLETE." },
      400,
    );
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

    const result = await clearIncompleteWorkouts(env.LEADS_DB, session.user.id);
    return json({
      ok: true,
      removedCount: result.removedCount,
      keptCount: result.keptCount,
      revision: result.revision,
      clearedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("clear_incomplete_failed", err);
    return json({ ok: false, error: "Eliminazione non riuscita." }, 500);
  }
}

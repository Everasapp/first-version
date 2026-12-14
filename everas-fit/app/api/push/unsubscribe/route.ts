import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  deleteByEndpoint,
  isValidPushEndpoint,
  jsonResponse,
} from "@/src/server/push/db";

export async function POST(request: Request) {
  let body: { endpoint?: unknown };
  try {
    body = (await request.json()) as { endpoint?: unknown };
  } catch {
    return jsonResponse({ ok: false, error: "Payload non valido." }, 400);
  }
  if (!isValidPushEndpoint(body.endpoint)) {
    return jsonResponse({ ok: false, error: "Endpoint non valido." }, 400);
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    if (!env.LEADS_DB) {
      return jsonResponse({ ok: false, error: "Database non configurato." }, 503);
    }
    await deleteByEndpoint(env.LEADS_DB, body.endpoint);
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error("push_unsubscribe_failed", err);
    return jsonResponse({ ok: false, error: "Disiscrizione non riuscita." }, 500);
  }
}

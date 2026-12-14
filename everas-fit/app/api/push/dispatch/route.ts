import { getCloudflareContext } from "@opennextjs/cloudflare";
import { jsonResponse } from "@/src/server/push/db";
import { runPushDispatch } from "@/src/server/push/dispatch";

/**
 * Invoked by Cron (custom worker) with CRON_SECRET.
 * Also usable manually for ops checks.
 */
export async function POST(request: Request) {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const secret = env.CRON_SECRET?.trim();
    const auth = request.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!secret || token !== secret) {
      return jsonResponse({ ok: false, error: "Non autorizzato." }, 401);
    }
    if (!env.LEADS_DB) {
      return jsonResponse({ ok: false, error: "Database non configurato." }, 503);
    }

    const stats = await runPushDispatch(env.LEADS_DB, env);
    return jsonResponse({ ok: true, stats });
  } catch (err) {
    console.error("push_dispatch_route_failed", err);
    return jsonResponse({ ok: false, error: "Dispatch non riuscito." }, 500);
  }
}

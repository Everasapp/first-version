import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  isValidPushEndpoint,
  jsonResponse,
  sanitizeSchedule,
  sanitizeTimezone,
  sanitizeWorkoutLabel,
  upsertSubscription,
} from "@/src/server/push/db";
import { normalizeLeads } from "@/src/server/push/scheduleMath";

type Body = {
  endpoint?: unknown;
  keys?: { p256dh?: unknown; auth?: unknown };
  timezone?: unknown;
  schedule?: unknown;
  leads?: unknown;
  enabled?: unknown;
  workoutLabel?: unknown;
  completedPrimary?: unknown;
  completedSecondary?: unknown;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return jsonResponse({ ok: false, error: "Payload non valido." }, 400);
  }

  if (!isValidPushEndpoint(body.endpoint)) {
    return jsonResponse({ ok: false, error: "Endpoint non valido." }, 400);
  }
  const p256dh = typeof body.keys?.p256dh === "string" ? body.keys.p256dh.trim() : "";
  const auth = typeof body.keys?.auth === "string" ? body.keys.auth.trim() : "";
  if (!p256dh || !auth || p256dh.length > 200 || auth.length > 100) {
    return jsonResponse({ ok: false, error: "Chiavi push non valide." }, 400);
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    if (!env.LEADS_DB) {
      return jsonResponse({ ok: false, error: "Database non configurato." }, 503);
    }
    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
      return jsonResponse({ ok: false, error: "Push non configurato." }, 503);
    }

    const result = await upsertSubscription(env.LEADS_DB, {
      endpoint: body.endpoint,
      p256dh,
      auth,
      timezone: sanitizeTimezone(body.timezone),
      schedule: sanitizeSchedule(body.schedule),
      leads: normalizeLeads(body.leads),
      enabled: body.enabled !== false,
      workoutLabel: sanitizeWorkoutLabel(body.workoutLabel),
      completedPrimary:
        typeof body.completedPrimary === "string" ? body.completedPrimary.slice(0, 10) : null,
      completedSecondary:
        typeof body.completedSecondary === "string"
          ? body.completedSecondary.slice(0, 10)
          : null,
    });

    return jsonResponse({ ok: true, nextFireAt: result.nextFireAt });
  } catch (err) {
    console.error("push_subscribe_failed", err);
    return jsonResponse({ ok: false, error: "Iscrizione non riuscita." }, 500);
  }
}

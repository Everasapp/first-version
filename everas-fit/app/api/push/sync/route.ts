import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  isValidPushEndpoint,
  jsonResponse,
  sanitizeSchedule,
  sanitizeTimezone,
  sanitizeWorkoutLabel,
  syncSubscriptionFields,
} from "@/src/server/push/db";
import { normalizeLeads } from "@/src/server/push/scheduleMath";

type Body = {
  endpoint?: unknown;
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

  try {
    const { env } = await getCloudflareContext({ async: true });
    if (!env.LEADS_DB) {
      return jsonResponse({ ok: false, error: "Database non configurato." }, 503);
    }

    const result = await syncSubscriptionFields(env.LEADS_DB, body.endpoint, {
      timezone: body.timezone !== undefined ? sanitizeTimezone(body.timezone) : undefined,
      schedule: body.schedule !== undefined ? sanitizeSchedule(body.schedule) : undefined,
      leads: body.leads !== undefined ? normalizeLeads(body.leads) : undefined,
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      workoutLabel:
        body.workoutLabel !== undefined
          ? sanitizeWorkoutLabel(body.workoutLabel)
          : undefined,
      completedPrimary:
        body.completedPrimary === null
          ? null
          : typeof body.completedPrimary === "string"
            ? body.completedPrimary.slice(0, 10)
            : undefined,
      completedSecondary:
        body.completedSecondary === null
          ? null
          : typeof body.completedSecondary === "string"
            ? body.completedSecondary.slice(0, 10)
            : undefined,
    });

    if (!result.ok) {
      return jsonResponse({ ok: false, error: "Sottoscrizione non trovata." }, 404);
    }
    return jsonResponse({ ok: true, nextFireAt: result.nextFireAt });
  } catch (err) {
    console.error("push_sync_failed", err);
    return jsonResponse({ ok: false, error: "Sync non riuscito." }, 500);
  }
}

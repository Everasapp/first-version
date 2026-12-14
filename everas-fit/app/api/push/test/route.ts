import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidPushEndpoint, jsonResponse } from "@/src/server/push/db";
import { reminderPayload } from "@/src/server/push/scheduleMath";
import { sendWebPush, vapidFromEnv } from "@/src/server/push/sendPush";

type Body = {
  endpoint?: unknown;
  keys?: { p256dh?: unknown; auth?: unknown };
  workoutLabel?: unknown;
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
  if (!p256dh || !auth) {
    return jsonResponse({ ok: false, error: "Chiavi push non valide." }, 400);
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const vapid = vapidFromEnv(env);
    if (!vapid) {
      return jsonResponse({ ok: false, error: "Push non configurato." }, 503);
    }

    const label =
      typeof body.workoutLabel === "string" && body.workoutLabel.trim()
        ? body.workoutLabel.trim().slice(0, 120)
        : "Notifica di prova";
    const content = reminderPayload(label, "primary", 0);

    const result = await sendWebPush({
      endpoint: body.endpoint,
      p256dh,
      auth,
      vapid,
      ttlSeconds: 300,
      payload: {
        title: content.title,
        body: `Prova: ${content.body}`,
        url: content.url,
        tag: "everasfit-test",
        kind: "workout-reminder-test",
      },
    });

    if (!result.ok && result.gone) {
      return jsonResponse({ ok: false, error: "Sottoscrizione scaduta." }, 410);
    }
    if (!result.ok) {
      return jsonResponse(
        { ok: false, error: `Invio non riuscito (${result.status}).` },
        502,
      );
    }
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error("push_test_failed", err);
    return jsonResponse({ ok: false, error: "Invio di prova non riuscito." }, 500);
  }
}

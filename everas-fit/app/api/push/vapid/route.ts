import { getCloudflareContext } from "@opennextjs/cloudflare";
import { jsonResponse } from "@/src/server/push/db";

export async function GET() {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const publicKey = env.VAPID_PUBLIC_KEY?.trim();
    if (!publicKey) {
      return jsonResponse({ ok: false, error: "VAPID non configurato." }, 503);
    }
    return jsonResponse({ ok: true, publicKey });
  } catch (err) {
    console.error("push_vapid_failed", err);
    return jsonResponse({ ok: false, error: "VAPID non disponibile." }, 500);
  }
}

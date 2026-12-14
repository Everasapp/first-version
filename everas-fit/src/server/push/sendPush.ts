import {
  buildPushPayload,
  type PushMessage,
  type PushSubscription,
  type VapidKeys,
} from "./vendor/webpush/main.js";

export type { VapidKeys };

export type PushSendResult =
  | { ok: true; status: number }
  | { ok: false; status: number; gone: boolean };

export async function sendWebPush(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  payload: Record<string, unknown>;
  vapid: VapidKeys;
  ttlSeconds?: number;
}): Promise<PushSendResult> {
  const subscription: PushSubscription = {
    endpoint: input.endpoint,
    expirationTime: null,
    keys: {
      p256dh: input.p256dh,
      auth: input.auth,
    },
  };

  const message: PushMessage = {
    data: JSON.stringify(input.payload),
    options: {
      ttl: input.ttlSeconds ?? 60 * 60,
      urgency: "high",
    },
  };

  const init = await buildPushPayload(message, subscription, input.vapid);
  const res = await fetch(input.endpoint, init);
  const gone = res.status === 404 || res.status === 410;
  if (!res.ok) {
    return { ok: false, status: res.status, gone };
  }
  return { ok: true, status: res.status };
}

export function vapidFromEnv(env: {
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}): VapidKeys | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  const subject = (env.VAPID_SUBJECT?.trim() || "mailto:hello@everas.it").trim();
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

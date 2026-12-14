# Workout push reminders (Web Push + Cron)

## Architecture

1. Client enables **Promemoria allenamenti** (Profilo) → Notification permission → `PushManager.subscribe(VAPID)`.
2. Subscription + compact schedule (days/times only) stored in D1 `push_subscriptions` (same Free DB as leads).
3. Cloudflare Cron `* * * * *` → custom `worker/index.ts` `scheduled` → `runPushDispatch` in-process (also available via `POST /api/push/dispatch` + `CRON_SECRET` for ops).
4. Dispatch selects due rows (`next_fire_at <= now`), encrypts with `@block65/webcrypto-web-push`, POSTs to browser push endpoint.
5. Service worker `push` → `showNotification`; click opens `/allenamento?from=reminder` **without** auto-starting the timer.

## Privacy

Stored server-side: push endpoint + keys, IANA timezone, schedule clocks, lead offsets, short workout label, completion date keys, dedupe key.  
**Not** stored: email, name, full profile, history, health metrics.

## Cloudflare Free

| Resource | Use |
|---|---|
| Workers requests | ~1,440 cron/day + subscribe/sync + 1 fetch per notification |
| CPU | 10 ms/invocation; crypto counts, `fetch` wait does not |
| D1 | `push_subscriptions` on existing `everas-fit-leads` |
| Cron Triggers | 1 of 5 account slots (`* * * * *`) |
| Secrets | `VAPID_PRIVATE_KEY`, `CRON_SECRET` (private never in client) |

No paid push vendor. No App Store / Play.

## Platform notes

- **Android / Chromium desktop**: full Web Push.
- **iOS 16.4+**: requires EverasFit added to Home Screen, then permission.
- Delivery is **not** second-accurate (OS + network + 1-minute cron).

## Ops

```bash
npx wrangler d1 migrations apply everas-fit-leads --remote
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put CRON_SECRET
```

Public VAPID + `APP_BASE_URL` live in `wrangler.jsonc` `vars`.

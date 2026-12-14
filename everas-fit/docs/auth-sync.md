# Account, OTP auth, and sync (Cloudflare Free)

## Why Safari looked “new”

Profile/history lived only in browser storage (localStorage/IndexedDB). Safari on iPhone is a different origin store than Chrome/desktop — no shared identity until account sync.

## Architecture

| Piece | Choice |
|---|---|
| Identity | Email + 6-digit OTP (no password) |
| Session | HttpOnly `everasfit_session` cookie (30 days), token hashed in D1 |
| Database | Existing D1 `everas-fit-leads` + migration `0003_auth_sync.sql` |
| Email OTP | **Resend Free** (`RESEND_API_KEY`) — Cloudflare Email Free cannot send to arbitrary customer addresses |
| Sync | Offline-first local write; push/pull JSON collections; merge by activity `id` (LWW, no silent drops) |
| Push reminders | `push_subscriptions.user_id` ready to bind devices to account |

## Cloudflare Free budget (MVP)

- D1: 5M rows read / 100k rows write / day; 5 GB storage — sync is infrequent (open app / manual / online), not per-second during workouts
- Workers: OTP + sync API share the 100k req/day Free quota with the site + cron
- Resend Free: up to 100 emails/day, 3k/month (OTP only)

## Official origin

Production URL: **https://fit.everas.it** (`APP_BASE_URL`). Relative API paths (`/api/...`) work on any host; cookies are host-scoped to `fit.everas.it`.

## Secrets Marina must set

1. **AUTH_SECRET** — random ≥24 chars (session/OTP pepper)  
   `npx wrangler secret put AUTH_SECRET`
2. **RESEND_API_KEY** — from [resend.com](https://resend.com) Free account  
   `npx wrangler secret put RESEND_API_KEY`
3. Optional **EMAIL_FROM** — verified sender on Resend for `everas.it`, e.g. `EverasFit <noreply@fit.everas.it>` or `EverasFit <noreply@everas.it>`  
   Until a domain is verified on Resend, use `EverasFit <onboarding@resend.dev>` (can only send to the Resend account owner email for testing).

Without `RESEND_API_KEY`, Accedi returns a clear error: email sending not configured.

## Migration of existing local profiles

1. Welcome detects local profile → **Collega account e sincronizza**
2. OTP to the onboarding email
3. Local backup key `everasfit-pre-migrate-backup-v1`
4. Push merge to `user_sync` (no forced onboarding redo)
5. Export/Import remains as emergency backup

## Logout / delete

- Logout: revokes session cookie, clears local training data (backup saved first when syncing)
- Delete account: removes remote user + sync + linked push rows (GDPR)

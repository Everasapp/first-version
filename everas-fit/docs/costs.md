# Infrastructure cost notes (MVP)

Goal: keep Phase 1 / early MVP at €0 beyond Cursor, within free quotas.

| Service | Use | Cost risk |
|---|---|---|
| GitHub | Source control | Free for private repo usage already in place |
| Cloudflare Workers | Host EverasFit | Free tier has request limits; commercial growth may need paid Workers |
| Cloudflare DNS | Custom Domain `fit.everas.it` on Worker | Free (zone already on Cloudflare) |
| Supabase (shared later) | Auth + DB | Free tier limits; shared Auth quota with EVERAS; health data isolation concerns |
| Web Speech API | Evera voice (Phase 4) | Browser API, free; quality varies |
| Local audio files | Workout music (Phase 4) | Storage/bandwidth only if hosted; licensing must be commercial-safe |
| Professional TTS | Optional later | Paid — requires approval |
| Web Push (VAPID) + Cron | Workout reminders via D1 + Workers | Free; ~1.4k cron req/day + per-notification fetch; no paid vendor |
| Push providers (OneSignal etc.) | Not used | Would leave free tier — not approved |
| R2 incremental cache | Optional OpenNext cache | Free tier available; not enabled (SSG uses Static Assets cache) |
| Cloudflare D1 (`LEADS_DB`) | Leads + auth sessions + user sync blobs | Free tier (5M reads / 100k writes / day) |
| Resend (transactional email) | OTP login codes only | Free tier (≤100/day); API key required — not a Cloudflare paid upgrade |

No paid APIs are enabled in Phase 1.

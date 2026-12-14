# PWA limitations (Phase 1 + install)

## Independent from EVERAS

- Manifest: `everas-fit/public/manifest.webmanifest`
- Service worker: `everas-fit/public/sw.js`
- Install UX: `src/components/pwa/`, `src/lib/pwa/install.ts`
- Scope is the EverasFit origin only; it does not replace EVERAS `public/sw.js`

## Caching policy

- Caches shell/navigation and icons only (`everasfit-shell-v9`)
- Does not cache personal profiles, body measurements, workout history, or health data
- Navigations use network-first to reduce stale UI after updates
- Bump `SHELL_CACHE` when shell/icon/brand assets or offline routes change

## Install UX

- Banner: Installa EverasFit / Non ora (7-day dismiss)
- Hidden in standalone, onboarding, allenamento, camminata
- Android/Chromium desktop: `beforeinstallprompt` when available
- iOS/iPadOS: Share → Aggiungi alla schermata Home instructions
- Other browsers: manual install instructions (no fake Installa button)
- Settings entry: Profilo → Installa EverasFit

## Data safety (browser ↔ installed)

- Same origin + same browser profile: localStorage and IndexedDB are shared between tab and standalone PWA on Chrome/Android and most desktop Chromium installs
- iOS Safari → Home Screen: storage is generally shared with Safari for the same origin; rare OS upgrades or “Clear History” can wipe it — export remains the safe transfer path
- Different browser / device / OS user: storage is **not** shared — use **Esporta profilo e storico** / Importa
- Service worker never reads or writes profile, history, walk sessions, or audio prefs
- Installing does not clear or overwrite existing local data

## Platform notes

### iOS / Safari

- Add to Home Screen supported; no native `beforeinstallprompt`
- Standalone display works; splash uses apple-touch-icon / theme colors where supported
- Web Push reminders: iOS 16.4+ only after Add to Home Screen (see `docs/push-reminders.md`)

### Android / Chrome

- Install prompt available when manifest + SW criteria are met
- Web Push workout reminders via VAPID + Cron (Cloudflare Free)

### Offline

- Offline shows cached shell routes when previously visited
- Interrupted workout/walk resume uses IndexedDB + localStorage dual-write (not SW)

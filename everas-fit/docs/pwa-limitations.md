# PWA limitations (Phase 1)

## Independent from EVERAS

- Manifest: `everas-fit/public/manifest.webmanifest`
- Service worker: `everas-fit/public/sw.js`
- Scope is the EverasFit origin only; it does not replace EVERAS `public/sw.js`

## Caching policy

- Caches shell/navigation and icons only
- Does not cache personal profiles, body measurements, workout history, or health data
- Navigations use network-first to reduce stale UI after updates

## Platform notes

### iOS / Safari

- Add to Home Screen supported; push notifications remain limited compared with Android
- Standalone display works; splash uses apple-touch-icon / theme colors where supported
- Background sync and reliable push require later native or paid providers — not enabled now

### Android / Chrome

- Install prompt available when manifest + SW criteria are met
- Push predisposed in architecture, not activated in Phase 1

### Offline

- Offline shows cached shell routes when previously visited
- Interrupted workout resume is documented for Phase 4; not implemented yet

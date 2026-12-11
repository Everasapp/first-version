# EverasFit — Architecture (Phase 1)

## Placement

- Repository: `Everasapp/first-version`
- Branch: `feature/everas-fit`
- App directory: `everas-fit/`
- Hosting target: Cloudflare Workers via `@opennextjs/cloudflare`
- Not using Vercel for EverasFit

## Runtime choice

- Next.js `16.4.6` (OpenNext Cloudflare peer requires `>=16.4.5` on the 16.x line; EVERAS remains on its own version)
- React 19
- Tailwind CSS 4
- Inter via `next/font`
- Phase 1 is UI-only with invented demo data and localStorage demo session

## Future split

The `everas-fit/` folder is self-contained (`package.json`, lockfile, app, public assets, Cloudflare config) so it can move to an independent repository later.

## Supabase

- Intended project (later): `pxybrwkbbcghegcezxbn`
- Proposed schema: `fitness` (draft SQL only; not applied)
- Cursor-connected project `eyyprcnbyhkygxiggais` must not be used
- Auth decision deferred to Phase 2

## Domains

- Future: `fit.everas.it`
- Phase 1: local `http://localhost:3001` only

# Remediation CPU Workers — stato P1–P4

**Data:** 11 dicembre 2026  
**Deploy produzione:** **non eseguito** (in attesa approvazione Marina)  
**Piano:** Cloudflare Workers **gratuito** invariato (no R2 / KV / Paid)

---

## Sintesi

| ID | Problema | Stato pre | Intervento | Stato post |
|----|----------|-----------|------------|------------|
| **P1** | HTML senza SSG cache interception | Non fatto | `staticAssetsIncrementalCache` + `enableCacheInterception: true` | **Implementato** (build + preview verificati) |
| **P2** | Middleware shim OpenNext | Non eliminabile | Mitigato da P1 (risposta da cache, no boot `handler.mjs` su hit SSG) | **Mitigato** |
| **P3** | Cold start / bundle ~3,4 MB | Non fatto | `routePreloadingBehavior: "none"` + P1 riduce frequenza boot | **Mitigato** |
| **P4** | SW network-first navigazioni | v4 network-first | **v5**: network-first conservato per aggiornamenti HTML/JS; shell offline ampliata; activate invalida v3/v4 | **Rafforzato (offline/update)** — conteggio hit online intenzionalmente non azzerato |

Training Engine, design e contenuti: **non modificati**.  
localStorage (`everasfit-profile-v1`, history, settings): **non toccato** dallo SW.

---

## Dettaglio interventi

### P1 — `open-next.config.ts`

```ts
incrementalCache: staticAssetsIncrementalCache,
enableCacheInterception: true,
routePreloadingBehavior: "none",
```

- Build OpenNext: `enableCacheInterception: true` e `cf-static-assets-incremental-cache` in `.open-next/.build/open-next.config*.mjs`
- Preview: `Populating Workers static assets... Successfully populated static assets cache`
- HTML risponde con `Cache-Control: s-maxage=31536000, stale-while-revalidate=2592000` (tipico SSG cached)

**Deploy:** usare `opennextjs-cloudflare deploy` (non `wrangler deploy` crudo) così la populate della cache static assets viene eseguita.

### P2 / P3

Il middleware shim resta nel worker (tassa framework). Con interception, i path prerenderizzati non devono caricare `server-functions/default/handler.mjs` (~3,4 MB) ad ogni navigazione. Cold start resta possibile sul primo isolate, ma meno frequente se HTML è servito dalla cache.

### P4 — Service Worker `everasfit-shell-v5`

| Comportamento | Scelta |
|---------------|--------|
| Navigazioni | **Network-first** + fallback cache (`/`, `/home`, …) — evita shell HTML stantia dopo deploy (hash `/_next/static`) |
| Offline | Precache shell: `/`, `/home`, `/allenamento`, `/progressi`, `/profilo`, `/onboarding`, manifest, icone PNG, logo WebP |
| Update da v4 | `activate` cancella cache ≠ `everasfit-shell-v5`; `skipWaiting` + `ServiceWorkerRegister` manda `SKIP_WAITING` al waiting worker |
| Media esercizi | **Escluse** dallo SW (`/placeholders/`, `/images/`, `/videos/`) |
| Dati utente | Solo localStorage pagina — SW non legge/scrive chiavi profilo/storico |

Cache-first puro sulle navigazioni è stato **scartato** a favore della sicurezza degli aggiornamenti PWA post-deploy; il risparmio CPU principale resta P1.

---

## Verifiche eseguite

| Check | Esito |
|-------|--------|
| `npm test` | 47/47 pass (engine / laterality / progressi) |
| `npm run build` + `tsc --noEmit` | OK |
| `npm run cf-build` | OK |
| Preview locale `opennextjs-cloudflare preview :8787` | Ready; populate cache OK |
| Route statiche `/` `/home` `/allenamento` `/progressi` `/profilo` `/onboarding` | HTTP 200 |
| Asset WebP / icone PNG / `sw.js` / manifest | 200; `_headers` applicati (`cf-cache-status: HIT` su assets) |
| SW servito | `everasfit-shell-v5` |
| Welcome UI (logo + Evera) su preview | OK |
| Confronto CPU produzione before/after | **Non disponibile** senza deploy; vedi latenze locali sotto |

### Latenze wall-clock preview locale (mediana, warm)

| Path | Mediana |
|------|---------|
| `/` | ~7 ms |
| `/home` | ~5 ms |
| `/allenamento` | ~5 ms |
| `/progressi` | ~13 ms |
| Asset WebP/PNG | ~3–6 ms |

Queste sono latenze totali locali (non CPU Cloudflare accounting). Dopo P1, HTML SSG non dovrebbe più richiedere il boot completo di Next sulla maggior parte degli hit; le metriche CPU free-tier vanno ricontrollate **24–48h dopo il deploy** (Workers Analytics / errori 1102).

---

## File toccati

- `open-next.config.ts` — P1/P3
- `public/sw.js` — v5 offline/update
- `src/components/layout/ServiceWorkerRegister.tsx` — attivazione update
- `docs/cloudflare-workers-cpu-remediation-report.md` — questo report

---

## Prossimo passo

1. **Approvazione deploy produzione** da Marina  
2. Deploy con `npx opennextjs-cloudflare deploy` (populate cache inclusa)  
3. Monitoraggio CPU 24–48h sul free tier  
4. Solo se sforamenti persistono: rivalutare Paid o ulteriori tagli hit (non prima scelta)

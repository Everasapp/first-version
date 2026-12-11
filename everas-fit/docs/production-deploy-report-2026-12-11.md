# Report deploy produzione EverasFit — 11 dicembre 2026

## Stato

| Voce | Valore |
|------|--------|
| **Esito** | **Pubblicato con successo** |
| **URL produzione** | https://everas-fit.m-canalis.workers.dev |
| **Worker** | `everas-fit` |
| **Version ID** | `f1a9a695-b4dd-422a-ac40-b8da79fcf13c` |
| **Commit** | `e074c4ff7fa41b298def133892d7892f3220815d` |
| **Branch remoto** | `origin/feature/everas-fit` |
| **Messaggio commit** | Ship EverasFit with WebP assets and OpenNext SSG cache for free-tier Workers. |
| **Piano Cloudflare** | **Free** — solo binding `ASSETS` (no R2, KV, Queues, Paid) |
| **Rollback** | Non necessario |

---

## Cosa è in produzione

1. **WebP** — esercizi, anatomia, brand; icone PWA PNG; Evera WebP preesistenti  
2. **OpenNext SSG cache** — `staticAssetsIncrementalCache` + `enableCacheInterception`  
3. **Service Worker v5** — shell offline ampliata, network-first navigazioni, invalidazione cache v4  
4. Training Engine / onboarding / Progressi / audio — invariati (client + localStorage)

---

## Verifiche live

| Check | Esito |
|-------|--------|
| `npm test` pre-deploy | **47/47** |
| `npm run cf-deploy` | OK — populate static assets cache + upload 98 asset |
| HTML `/` `/home` `/allenamento` `/progressi` `/profilo` `/onboarding` | **200** + `s-maxage=31536000` |
| `/sw.js` | **v5** (`everasfit-shell-v5`) |
| Cache browser dopo visita | `everasfit-shell-v5` (no v4) |
| WebP logo / esercizi / anatomia / Evera | **200** `image/webp` |
| JPG legacy esercizi | **404** |
| Welcome + logo + Evera | OK |
| Onboarding `/onboarding` | OK |
| Home + calendario + engine Beginner | OK (profilo localStorage) |
| Allenamento Total Body A 1/7 | OK |
| Offline (Network offline) → `/home` | **OK** (shell SW) |
| `wrangler.jsonc` bindings | Solo `ASSETS` |
| Errori critici / rollback | Nessuno |

### CPU

- Deploy Worker startup time dichiarato: **88 ms** (boot isolate, non per-request).  
- HTML live con header SSG cache (`s-maxage=31536000`) — percorso allineato a P1.  
- Confronto metriche CPU free-tier 24h **prima/dopo**: non ancora disponibile in dashboard; monitorare 24–48h (errori 1102 / Workers CPU).

---

## Git

```
commit e074c4ff7fa41b298def133892d7892f3220815d
branch feature/everas-fit → origin/feature/everas-fit
278 files changed
```

Push: creato `origin/feature/everas-fit` (PR opzionale su GitHub).

---

## Criticità residue

1. **CPU analytics**: confermare calo sforamenti free-tier nelle 24–48h successive.  
2. **SW network-first**: riduce rischio HTML stantio post-deploy; hit Worker sulle navigazioni online restano (mitigati da P1).  
3. **Dominio custom** (`fit.everas.it`): non configurato in questo deploy — URL attuale workers.dev.  
4. **Observability** `enabled: false` in wrangler — log runtime limitati finché non si abilita (gratis con limiti CF).

---

## Comandi usati

```bash
git commit / git push -u origin HEAD:feature/everas-fit
cd everas-fit && npm test && npm run cf-deploy
```

# Audit Cloudflare Workers — limite CPU piano gratuito

**Data:** 11 dicembre 2026  
**Progetto:** EverasFit (`everas-fit` Worker)  
**Ambito:** sola analisi — nessuna modifica a codice, config di produzione o database  
**Trigger:** notifica Cloudflare: Workers hanno superato il limite CPU free (≥100 volte / 24h)

---

## Sintesi esecutiva

EverasFit gira su **un solo** Cloudflare Worker (OpenNext). Il motore di allenamento, calendario e profili sono **client + localStorage**: non spiegano il superamento dei **10 ms CPU/richiesta** del free tier.

La causa più probabile è **architetturale/platform**: ogni navigazione HTML passa dal Worker OpenNext, che importa un handler Next.js di **~3,4 MB** senza **cache interception / incremental cache SSG**. Su piano gratuito, caricare e eseguire quel percorso supera spesso i 10 ms anche per pagine prerenderizzate.

**Workers Paid non è obbligatorio** per questa app se si configura OpenNext per sito SSG statico. Paid è un palliativo se non si corregge il serving HTML.

---

## 1. Workers e configurazione

| Voce | Valore |
|------|--------|
| Nome Worker | `everas-fit` |
| Entry | `.open-next/worker.js` |
| Config | [`wrangler.jsonc`](../wrangler.jsonc) |
| OpenNext | [`open-next.config.ts`](../open-next.config.ts) → `defineCloudflareConfig({})` |
| Compat | `nodejs_compat`, `global_fetch_strictly_public` |
| Assets | `.open-next/assets` → binding `ASSETS` |
| Cron / Queues / DO bindings | **Assenti** |
| R2 / D1 / KV | **Assenti** |
| API routes `app/api` | **Assenti** |
| `middleware.ts` app | **Assente** |

**Altri Workers EverasFit:** nessuno trovato nel repo. (Account Cloudflare può avere altri progetti; questo audit copre solo EverasFit.)

Il build OpenNext **esporta** classi DO (`DOQueueHandler`, `DOShardedTagCache`, `BucketCachePurge`) ma **non** sono bindate in `wrangler.jsonc` → non eseguono lavoro a runtime.

---

## 2. Problemi individuati

### P1 — Critico: HTML via full Next server senza SSG cache interception

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | `open-next.config.ts` è vuoto (no R2, ma anche **no** `staticAssetsIncrementalCache` / `enableCacheInterception`). Le pagine sono tutte SSG, ma le navigazioni possono comunque bootare `handler.mjs` (~3,4 MB). |
| **File** | `open-next.config.ts`, `.open-next/worker.js`, `.open-next/server-functions/default/handler.mjs` |
| **Funzioni** | `fetch` in `worker.js` → `middlewareHandler` → `import("./server-functions/default/handler.mjs")` |
| **Gravità** | **Critica** — allineata al sintomo “CPU >10 ms × 100+/giorno” |
| **Soluzione consigliata** | Config OpenNext per sito SSG (cache interception + incremental cache su static assets, senza R2 se possibile secondo docs OpenNext correnti). Verificare dopo deploy che HTML sia servito da cache/assets e non riesegua Next ad ogni hit. |

### P2 — Alta: middleware shim OpenNext su ogni hit Worker

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | Anche senza `middleware.ts` app, OpenNext include `.open-next/middleware/handler.mjs` e lo esegue prima dell’handler. |
| **File** | `.open-next/worker.js`, `.open-next/middleware/handler.mjs` |
| **Gravità** | **Alta** (tassa framework) |
| **Soluzione** | Ridurre hit Worker su HTML (P1); non eliminabile del tutto finché si usa OpenNext per document requests. |

### P3 — Alta: cold start + `nodejs_compat` + bundle server grande

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | Albero `server-functions` ~23 MB; handler singolo ~3,4 MB; flag Node. Isolate freddi consumano CPU subito. |
| **File** | `.open-next/server-functions/**`, `wrangler.jsonc` |
| **Gravità** | **Alta** su free tier |
| **Soluzione** | P1 riduce frequenza di boot; evitare lavoro server aggiuntivo; Paid solo se si introduce SSR reale. |

### P4 — Media: Service Worker network-first sulle navigazioni

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | `public/sw.js` + `ServiceWorkerRegister`: navigazioni spesso network-first → ogni apertura pagina ripete richiesta all’origine Worker. |
| **File** | `public/sw.js`, registrazione in layout |
| **Gravità** | **Media** (aumenta *conteggio* di hit Worker, non la CPU dell’engine) |
| **Soluzione** | Dopo P1: valutare cache-first / stale-while-revalidate per HTML statico; non blocca P1. |

### P5 — Bassa: path `/_next/image` ancora nel worker

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | `worker.js` gestisce ancora image optimization; in app `images.unoptimized: true` → path raro. |
| **File** | `next.config.ts`, `.open-next/worker.js` |
| **Gravità** | **Bassa** |
| **Soluzione** | Monitorare analytics; mantenere `unoptimized: true`. |

### P6 — Non causa Worker CPU: motore training / calendario

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | Nessuno lato Worker |
| **File** | `src/fitness/session/buildQueue.ts`, `useWorkoutSession.ts`, `src/fitness/dashboard.ts`, `src/fitness/engine/**`, `src/fitness/storage.ts`, `src/profile/storage.ts` |
| **Esecuzione** | Browser + `localStorage` |
| **Gravità** | **N/A per CPU Worker** (rilevante solo per performance device utente) |
| **Soluzione** | Nessuno spostamento server consigliato; mantenere client (privacy, free tier). |

### P7 — Non causa: loop server, polling API, cron

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | Non presenti lato Worker |
| **Note** | Timer client (sessione, reminder) restano sul device |
| **Gravità** | N/A |

### P8 — Bassa/scalabilità: asset statici grandi

| Campo | Dettaglio |
|-------|-----------|
| **Problema** | `public/` ~11 MB; video welcome ~3,4 MB; molte JPG esercizi |
| **Impatto** | Bandwidth / TTFB UX, non tipicamente CPU Worker se serviti da Static Assets |
| **Gravità** | **Bassa** per CPU; **media** per UX mobile |
| **Soluzione** | Compressione video; CDN/assets già in uso; non spingere immagini dal Worker |

---

## 3. Matrice route (SSR vs static)

Tutte le route app risultano **prerender static** (nessuna `dynamic`/`cookies`/`headers` server rilevata):

| Route | Rendering | Note |
|-------|-----------|------|
| `/` | Static shell + client | Welcome |
| `/home` | Static + client dashboard | Calendario client |
| `/allenamento` | `"use client"` | Queue client |
| `/progressi`, `/profilo`, `/onboarding`, `/debug/speech` | Client | localStorage |

Il problema non è “SSR pesante dell’engine”, ma **serving del documento statico attraverso il runtime Next sul Worker**.

---

## 4. Immagini e cache

| Aspetto | Stato |
|---------|--------|
| `next/image` | Usato; `unoptimized: true` |
| Ottimizzazione Worker | Evitata nel percorso normale |
| Static Assets | Binding `ASSETS` — asset tipicamente fuori dal budget CPU Worker |
| `_headers` | Cache per `/_next/static/*` |

Nuove JPG Fase B in `public/placeholders/exercises/` aumentano storage/bandwidth, non la CPU del training engine sul Worker.

---

## 5. Cosa spostare lato client?

| Elaborazione | Dove è oggi | Spostare? |
|--------------|-------------|-----------|
| Generazione programmi / laterality / durata | Client | Già client — OK |
| Calendario / reminder | Client | OK |
| Profilo / storico | localStorage | OK (privacy) |
| Serving HTML SSG | Worker OpenNext | Non “spostare client”: **servire da cache/assets** |
| Auth server / API | Assenti | Non introdurre su free tier senza necessità |

Sicurezza/privacy: dati fitness restano sul device — allineato ai vincoli prodotto (no Supabase).

---

## 6. Scalabilità pre-pubblicazione

| Rischio | Nota |
|---------|------|
| Traffico navigazione | Moltiplicatore di hit Worker HTML se P1 non risolto |
| Crescita catalogo/immagini | Bandwidth Assets, non CPU engine |
| Futuro SSR/auth/ISR | Richiederebbe Paid e/o R2/queue — oggi non necessario |
| Concorrenza utenti | Free tier fragile su OpenNext “full Next” per HTML |

---

## 7. Piano gratuito vs Workers Paid

| Domanda | Risposta |
|---------|----------|
| Il free tier è sufficiente **con architettura corretta SSG**? | **Sì, plausibile** per MVP locale-first + pagine statiche |
| Il free tier è sufficiente **con config attuale**? | **No** — i 100+ sforamenti CPU lo confermano |
| Serve Paid **adesso**? | **No come prima scelta.** Prima: fix OpenNext SSG caching + riduci hit HTML |
| Quando Paid ha senso? | SSR reale, API auth, ISR con revalidate queue, traffico document molto alto anche dopo fix, o se si rifiuta di cambiare OpenNext config |

**Raccomandazione:** non passare a Paid solo per mascherare il boot di Next; correggere il path HTML (P1), misurare 24–48h, poi rivalutare.

---

## 8. Piano di intervento proposto (in attesa approvazione)

1. **Config OpenNext SSG** (cache interception / incremental cache static assets secondo docs `@opennextjs/cloudflare` della versione in uso).  
2. **Rebuild + deploy** (solo dopo tua OK).  
3. **Verifica** Cloudflare metrics: CPU time, 1102 errors, request count HTML vs assets.  
4. **Opzionale:** tuning Service Worker cache HTML.  
5. **Paid** solo se dopo (1–4) gli sforamenti restano rilevanti.

---

## 9. Cosa non è stato toccato

- Nessuna modifica a `wrangler.jsonc` / OpenNext / codice  
- Nessun deploy  
- Nessuna lettura di secret di produzione oltre i file repo  
- Account-wide: altri Workers fuori da questo repo non audiati

---

## 10. Riferimenti interni

- [`docs/costs.md`](costs.md) — intent free tier  
- [`docs/architecture.md`](architecture.md) — host Workers + OpenNext  
- [`open-next.config.ts`](../open-next.config.ts) — config vuota Phase 1  

**Prossimo passo (aggiornato 11 dic 2026):** remediation P1–P4 applicata in repo — vedi [`docs/cloudflare-workers-cpu-remediation-report.md`](cloudflare-workers-cpu-remediation-report.md). **Deploy produzione ancora in attesa di approvazione.**

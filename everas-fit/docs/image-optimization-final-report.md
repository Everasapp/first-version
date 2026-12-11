# Report finale — ottimizzazione immagini EverasFit → WebP

**Data:** 11 dicembre 2026  
**Scope:** opzione B (esercizi + anatomia + brand + Evera JPG; icone PWA restano PNG)  
**Deploy:** non eseguito (in attesa approvazione)

---

## Risultati peso

| Metrica | Valore |
|---------|--------|
| Peso iniziale (68 sorgenti JPG/PNG) | **7,21 MB** |
| Peso finale (66 WebP nuovi + `evera-original.webp` già presente) | **2,99 MB** |
| **Risparmio** | **4,22 MB (−58,6%)** |

### Dettaglio post-conversione

| Area | File | Peso |
|------|------|------|
| Esercizi `.webp` | 57 | 2,46 MB |
| Anatomia `.webp` | 8 | 0,41 MB |
| Brand `.webp` | 1 | 20 KB |
| Evera `.webp` (4 preesistenti, invariati) | 4 | 0,28 MB |
| Icone PWA `.png` (invariate) | 4 | 119 KB |
| **Totale raster `public/`** | **74** | **3,29 MB** |

- Qualità WebP: **q80** (nessun file più pesante dell’originale).
- Esercizi: risoluzione originale preservata (già ≤1280×720; nessun upscaling).
- `evera-avatar/half/portrait/original.webp`: **byte-identical**, non ritoccati.
- Originali JPG/PNG dello scope B eliminati dopo verifica decode + smoke UI.

---

## Verifiche

| Check | Esito |
|-------|--------|
| Decode Sharp campioni (esercizi, anatomia, logo) | OK |
| QA visiva campioni (dead-bug, pallof, muscle-glutes, logo) | OK |
| Riferimenti runtime → file esistenti | 62/62 OK |
| Bundle build senza `.jpg` placeholders/brand | OK (solo `.webp`) |
| `npm test` | 47/47 pass |
| `npm run build` | OK (static generation) |
| Smoke HTTP WebP + home/progressi/allenamento | 200 |
| JPG legacy esercizi | 404 |
| SW `everasfit-shell-v4` + icone PNG in shell | OK |
| `images.unoptimized: true` (no resize runtime Workers) | invariato |

**Offline PWA:** lo SW continua a precacheare solo shell (`/`, manifest, icon-192/512 PNG). Navigazioni network-first; icone/manifest cache-first. Le foto esercizi **non** entrano nella shell cache (evita gonfiaggio SW). Invalidazione: bump `SHELL_CACHE` → v4 + TTL asset 1 giorno con SWR 7 giorni in `_headers` (applicato su Cloudflare Pages).

---

## File / aree modificate

### Nuovi
- `scripts/optimize-everasfit-images.mjs` — Sharp riutilizzabile (`npm run optimize:images`)
- `docs/image-optimization-final-report.md` (questo file)

### Asset
- `public/placeholders/exercises/*.webp` (57)
- `public/placeholders/anatomy/*.webp` (8)
- `public/brand/everasfit-logo.webp`
- Eliminati i corrispondenti JPG/PNG (+ `evera-original.jpg`, brand jpg/png)

### Codice / config
- `src/fitness/visuals.ts` — path `.webp`
- `src/fitness/progress/macroAreas.ts` — path `.webp`
- `src/components/layout/BrandLogo.tsx` — logo `.webp`
- `src/components/fitness/GuidedWorkoutSession.tsx` — `loading="eager"` + `fetchPriority="high"`
- `src/components/progress/MacroAreaRow.tsx` — `loading="lazy"`
- `public/_headers` — cache `/placeholders/*`, `/images/*`, `/brand/*`
- `public/sw.js` — cache shell **v4**
- `public/placeholders/anatomy/README.md`
- `package.json` — script `optimize:images` + dep `sharp`

### Invariati (volutamente)
- `public/icons/*.png`, `manifest.webmanifest` icone PNG
- `src/content/evera.ts` (già WebP)
- `next.config.ts` `images.unoptimized: true`

---

## Uso futuro

```bash
# Drop JPG/PNG in exercises|anatomy|brand|evera, poi:
npm run optimize:images

# Dopo verifica visiva:
npm run optimize:images -- --delete-originals
```

Flag: `--force`, `--dry-run`, path espliciti.

---

## Non fatto
- Deploy produzione / Cloudflare
- Conversione icone PWA
- Alterazioni layout/grafica/funzioni

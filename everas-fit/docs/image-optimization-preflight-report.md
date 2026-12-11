# Report preflight — ottimizzazione immagini EverasFit → WebP

**Data:** 11 dicembre 2026  
**Stato:** sola analisi — **nessuna conversione applicata**  
**Attesa:** approvazione Marina prima di script, conversione, aggiornamento riferimenti ed eventuale cancellazione originali

---

## 1. Inventario

| Formato | File in `public/` | Peso |
|---------|-------------------|------|
| JPG/JPEG | **67** | **7,02 MB** |
| PNG | **5** | **0,31 MB** |
| WebP (già presenti) | **4** | **0,28 MB** |
| **Totale raster** | **76** | **~7,60 MB** |
| **Da convertire (JPG+PNG)** | **72** | **7,32 MB** |

SVG (18) esclusi dallo scope (vettoriali).

### Per cartella (convertibili)

| Cartella | N. | Peso attuale | Note |
|----------|-----|--------------|------|
| `public/placeholders/exercises/` | 57 | 5,74 MB | Demo esercizi 16:9 (tipicamente 1024×576) |
| `public/placeholders/anatomy/` | 8 | 1,09 MB | Macroaree Progressi |
| `public/images/evera/` | 1 JPG (+4 WebP già ok) | 0,16 MB JPG | `evera-original.jpg`; avatar/half già `.webp` |
| `public/brand/` | 2 | 0,23 MB | logo PNG 200 KB + JPG 36 KB |
| `public/icons/` | 4 PNG | 0,12 MB | PWA / apple-touch |

### Pesi estremi
- Media JPG: **~107 KB** (molti già nella fascia 80–150 KB).
- >150 KB: **4** file (anatomy glutes/back + evera-original + cooldown-stretch).
- >200 KB: **1** file (`everasfit-logo.png` ~196 KB).

---

## 2. Risparmio stimato (WebP q≈80, esercizi ≤1280×720)

Ipotesi conservative (foto già compresse in JPG):

| Metrica | Valore |
|---------|--------|
| Peso attuale convertibili | **7,32 MB** |
| Peso stimato post-WebP | **~4,0 MB** |
| **Risparmio stimato** | **~3,3 MB (~45%)** |
| Target per esercizio | 80–150 KB (cap 200 KB) |

Nota: molti JPG esercizi sono già ~90–120 KB a 1024×576; il guadagno WebP sarà **moderato** su quelli, più evidente su anatomy/logo/original.

---

## 3. Riferimenti codice da aggiornare (dopo approvazione)

| Area | File principali |
|------|-----------------|
| Path esercizi | `src/fitness/visuals.ts` (tutti `*.jpg` → `*.webp`) |
| Anatomia Progressi | `src/fitness/progress/macroAreas.ts` |
| Evera / brand | `src/content/evera.ts` (o equivalenti), componenti `EveraAvatar`, `BrandLogo`, `GoalCard` |
| PWA | `public/manifest.webmanifest`, `public/sw.js`, `workoutReminder.ts` |
| Config | `next.config.ts` già `images.unoptimized: true` (ok vs CPU Workers) |
| Docs | vari `docs/*.md` (opzionale, non runtime) |

Nessun database remoto (localStorage only).

---

## 4. Cache CDN / Service Worker (stato attuale)

| Voce | Stato |
|------|--------|
| `public/_headers` | Cache lunga su `/_next/static/*`; **manca** regola esplicita per `/placeholders/*` e `/images/*` |
| `sw.js` | Cache-first solo `/icons/` + manifest; **non** cachea le foto esercizi (corretto per non gonfiare SW) |
| Runtime CF image resize | Evitato (`unoptimized: true`) — da mantenere |

**Proposta post-approvazione:** aggiungere in `_headers` cache lunga per `/placeholders/*`, `/images/*`, `/brand/*` (es. `max-age=604800` o immutable se versionati).

---

## 5. Lazy loading

Oggi molte demo usano `<img>` o `next/image` senza `loading="lazy"` sistematico (soprattutto sessione guidata = above-the-fold).

**Proposta:** `loading="lazy"` su liste/cataloghi/Progressi; **eager** (o default) solo per immagine esercizio corrente in sessione guidata e hero Evera.

---

## 6. Eccezioni / decisioni da confermare

1. **Icone PWA (`icon-192/512`, `maskable`, `apple-touch`)**  
   Alcuni client (iOS Safari, install prompt) preferiscono ancora **PNG**.  
   **Raccomandazione:** convertire in WebP **in parallelo** ma **mantenere PNG** negli URL di `manifest` / `apple-touch` finché non testiamo install PWA; oppure dual-publish (PNG + WebP) senza rimuovere PNG icone.

2. **Logo brand**  
   Esistono già `everasfit-logo.png` e `.jpg`. Conversione WebP + aggiornamento componenti; valutare se tenere un PNG piccolo per favicon legacy.

3. **Eliminazione originali**  
   Solo dopo verifica visuale in localhost (come da tuo brief).

4. **Nuove immagini Fase B non ancora scattate**  
   Lo script Sharp le processerà al drop in `exercises/`.

---

## 7. Piano di implementazione (dopo OK)

1. Script `scripts/optimize-everasfit-images.mjs` (Sharp): resize max 1280×720 per esercizi, q80 con loop fino a ≤200 KB se possibile.  
2. Generare `.webp` affianco agli originali.  
3. Aggiornare riferimenti TS/tsx/manifest/SW.  
4. Lazy loading selettivo.  
5. Estendere `_headers` per placeholders.  
6. Smoke visuale su `/allenamento`, `/progressi`, home.  
7. Solo allora rimuovere JPG/PNG sostituiti (icone: secondo decisione §6).

**Non in scope:** cambio layout/grafica/funzioni; deploy; Workers Paid.

---

## 8. Richiesta approvazione

Confermi di procedere con:

- A) Conversione **tutti** i 72 JPG/PNG (icone incluse → WebP + eventuale keep PNG manifest), oppure  
- B) Conversione **esercizi + anatomy + evera/brand**, **icone PWA lasciate in PNG**?

Default consigliato se non specifichi: **B**.

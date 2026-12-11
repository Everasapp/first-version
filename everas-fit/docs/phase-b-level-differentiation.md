# Fase B.1 — Differenziazione reale dei livelli

**Data:** 11 dicembre 2026  
**Stato:** solo analisi e progettazione — **nessuna modifica ai programmi in codice**  
**Prerequisito:** Fase A approvata (`docs/phase-a-training-fixes-report.md`)  
**Prossimo passo:** approvazione Marina delle composizioni → implementazione catalogo/sessioni (B.2) → scatto immagini

Vincoli rispettati: un solo catalogo centralizzato; no Supabase/Vercel/servizi a pagamento; profili e storico intatti; localhost:3001; Fase C musica non avviata; nessun commit/push/deploy.

---

## 1. Diagnosi dell’esistente

### 1.1 Catalogo

| Voce | Valore |
|------|--------|
| Esercizi totali | **54** (20 base + 34 extended) |
| Image key in uso | **47** (7 gruppi con asset condiviso DB/variante BW) |
| Sessioni template | **21** (7 × 3 livelli) |
| Laterality Fase A | Copertura completa sui 54 ID |

Il catalogo è già ricco di regressioni (bodyweight, standing/seated mobility) ma **è nato come Total Body Beginner + estensioni**. Intermediate e Advanced riusano quasi gli stessi ID main.

### 1.2 Sovrapposizione attuale (main block, unione sulle 7 sessioni)

| Confronto | ID condivisi | Jaccard | Lettura |
|-----------|--------------|---------|---------|
| Beginner ∩ Intermediate | 27 | **~96%** | Solo Beginner-exclusive: `ex-chair-squat` |
| Beginner ∩ Advanced | 27 | **~96%** | Idem |
| Intermediate ∩ Advanced | 27 | **100%** | Stesso pool movimenti |

**Conclusione:** oggi i livelli si distinguono soprattutto per **volume** (Beginner ~1×8 / rest lunghi; Intermediate ~2×10; Advanced ~3×12 / rest corti), non per **identità di movimento**. L’utente percepisce “lo stesso allenamento più pesante”.

### 1.3 Cosa tenere

- Struttura 7 focus invariata (Total Body A → Mobilità).
- Motore Fase A (laterality, timer, storico lati, Progressi 8 macroaree).
- Adaptation: età → priorità; livello/feedback/attrezzatura → difficoltà (già corretto in A).
- Beginner session set come **baseline accessibile** (minori ritocchi in B.2).
- Varianti BW / standing già mappate come regressioni.

### 1.4 Cosa cambiare in B.2 (dopo approvazione)

1. Introdurre **progressioni concrete** (nuovi ID), non solo +serie/+rep.  
2. Ribilanciare Intermediate e Advanced con esercizi distinti.  
3. Mantenere alcuni fondamentali condivisi (push a parete/inclinato, hinge, bridge, row, balance support) dove pedagogicamente utili.  
4. Advanced **senza** salti, plyo, burpee, impatto articolare alto.

Documenti correlati:
- `docs/intermediate-session-plan.md`
- `docs/advanced-session-plan.md`
- `docs/new-exercise-images-required.md`

---

## 2. Identità dei tre livelli (prodotto)

| | Beginner | Intermediate | Advanced |
|---|----------|--------------|----------|
| Chi | Chi inizia o riprende | Familiarità con i fondamentali | Buona esperienza, controllo |
| Linguaggio motore | Supporto, tempo, istruzioni lunghe | Coordinazione, resistenza, multiarticolari | Controllo, unilaterale evoluto, combinazioni controllate |
| Pattern tipici | Chair squat, wall push-up, bridge bilaterale, dead bug easy, balance con supporto | Sit-to-stand / squat a tocco, incline push-up, single-leg bridge, reverse lunge supportato, RDL light, Pallof | Split squat, knee push-up, single-arm row, single-leg RDL, side plank piedi, farmer march, dead bug full |
| Volume tipico main | 1–2 × 6–10 · rest 60–75s | 2–3 × 8–12 · rest 40–55s | 2–3 × 8–12 · rest 30–45s · più tempo sotto tensione |
| Impatto | Minimo | Basso | Basso–moderato **controllato** (mai esplosivo) |
| Età | Non determina il livello | Over 50 allenata può stare qui | Idem se capacità e recupero lo consentono |

Regola prodotto: **età orienta priorità (equilibrio, mobilità, bone health), non chiude Intermediate/Advanced.**

---

## 3. Analisi catalogo — scheda attributi (sintesi)

Per ogni esercizio del catalogo attuale sono stati considerati (inventario completo nell’agente di esplorazione + `laterality.ts`):

| Attributo | Come è derivato oggi |
|-----------|----------------------|
| Livello minimo consigliato | Implicito (tutto Beginner-safe); in B.2 diventa campo esplicito `minLevel` |
| Difficoltà tecnica | Qualitativa 1–5 (progetto sotto) |
| Intensità | Volume sessione + carico / hold |
| Muscoli | `primaryMuscles` / `secondaryMuscles` |
| Attrezzatura | `equipment` |
| Posizione | `startingPosition` + standing/seated variants |
| Lateralità | Protocollo Fase A |
| Impatto articolare | Basso su tutto il catalogo attuale (nessun plyo) |
| Equilibrio / mobilità | Da phaseRole + ID (balance, stretch, cat-cow…) |
| Limitazioni | `safetyFlags` / note validazione |
| Progressione / regressione | `simplifiedVariantId`, `standingVariantId`, `noEquipmentVariantId` |
| Alternative | Stesse varianti + adaptation equipment |

### 3.1 Catene di progressione proposte (fondamentali)

| Famiglia | Regressione | Standard Beginner | Intermediate | Advanced |
|----------|-------------|-------------------|--------------|----------|
| Squat / sit | — | `ex-chair-squat` | `ex-sit-to-stand` → **`ex-squat-touch-chair`** (nuovo) | **`ex-split-squat-support`** (nuovo) |
| Hinge | `wu-hinge-prep` | `ex-standing-hip-hinge` | **`ex-db-rdl-light`** (nuovo) | **`ex-single-leg-rdl-support`** (nuovo) |
| Push | — | `ex-wall-pushup` | **`ex-incline-pushup-counter`** (nuovo) | **`ex-knee-pushup`** (nuovo) |
| Pull | BW row | `ex-db-row` | `ex-db-row` densità + **`ex-scapular-plus-row-pause`** (opz.) | **`ex-single-arm-db-row`** (nuovo) |
| Glutei | — | `ex-glute-bridge` | **`ex-glute-bridge-march`** / **`ex-single-leg-glute-bridge`** | Single-leg bridge densità + controllo |
| Core | `ex-pelvic-tilt` | `ex-dead-bug-easy` | **`ex-dead-bug-extended`**, **`ex-pallof-press-hold`** | **`ex-dead-bug-full`**, **`ex-side-plank-feet-short`** |
| Affondo / step | — | `ex-low-step-up` (solo se gradino sicuro) | **`ex-reverse-lunge-support`** | Split squat (sopra) |
| Carry / anti-rot. | BW suitcase | `ex-suitcase-hold` | Suitcase densità + Pallof | **`ex-farmer-march-inplace`** |
| Equilibrio | soft sway | `ex-single-leg-balance-support` | Hold più lunghi, meno supporto verbale | Hold + reaching controllato (**`ex-single-leg-reach-support`**) |
| Mobilità | seated variants | cat-cow, WGS mod, hip flexor | densità + **`ex-thread-the-needle`**, **`ex-90-90-hip`** | + **`ex-open-book-thoracic`**, controllo ampiezza |

Assi di progressione ammessi (uno alla volta in adaptation): carico · reps · serie · controllo/tempo · ampiezza · stabilità · coordinazione · durata · TUT.  
**Mai** escalare dopo feedback dolore / too_hard.

---

## 4. Matrice comparativa 21 sessioni — stato attuale vs target

Legenda target: **B** = resta simile a oggi · **Δ** = composizione ripensata · **NEW** = nuovi ID nel main.

| # | Focus | Beginner | Intermediate (oggi → target) | Advanced (oggi → target) |
|---|-------|----------|------------------------------|--------------------------|
| 1 | Total Body A | B (chair squat + fundamentals) | volume only → **Δ** squat-touch, incline push, march bridge, woodchop | volume only → **Δ** split squat, knee push, SL RDL light, SA row |
| 2 | Gambe e glutei | B | step-up/hinge densità → **Δ** + reverse lunge + SL bridge + RDL | densità → **Δ** split squat + SL RDL + abduction densità |
| 3 | Upper Body | B | densità → **Δ** incline push + press + pause row + suitcase | densità → **Δ** knee push + SA row + half-kneeling press |
| 4 | Core / postura / equilibrio | B | densità hold → **Δ** + Pallof + dead bug extended | densità → **Δ** + side plank feet + dead bug full + reach |
| 5 | Total Body B | B (sit-to-stand mix) | step-up mix → **Δ** pattern diversi da A | densità → **Δ** mix avanzato distinto da A e da Int |
| 6 | Forza funzionale | B | rest corti → **Δ** reverse lunge + RDL + Pallof + farmer prep | rest corti → **Δ** farmer march + split + SA row |
| 7 | Mobilità / recupero | B (+ standing track) | hold lunghi → **Δ** + thread-the-needle / 90-90 | hold + woodchop → **Δ** + open-book; woodchop fuori da mobilità pura |

Dettaglio slot Intermediate/Advanced: file dedicati.

### 4.1 Matrice volume tipico (main, dopo B.2)

| Livello | Serie × Rip (reps) | Hold tipici | Rest tipico |
|---------|-------------------|-------------|-------------|
| Beginner | 1–2 × 6–10 | 20–25s / lato se sequenziale | 60–75s |
| Intermediate | 2–3 × 8–12 | 25–35s | 40–55s |
| Advanced | 2–3 × 8–12 (spesso tempo 3-1-1) | 30–40s | 30–45s |

Attrezzatura comune: sedia, parete, manubri leggeri, tappetino, supporto.  
Advanced non richiede attrezzi “da palestra” oltre manubri + eventuale gradino basso stabile già usato.

---

## 5. Grado di sovrapposizione — target dopo B.2

Stima su **ID main unici** (progetto negli altri doc):

| Pair | Shared stimati | Jaccard target | vs oggi |
|------|----------------|----------------|---------|
| Beg ∩ Int | ~12–14 | **~40–50%** | da 96% |
| Beg ∩ Adv | ~8–10 | **~25–35%** | da 96% |
| Int ∩ Adv | ~14–16 | **~45–55%** | da 100% |

Condivisione intenzionale: wall/incline/knee push chain, hinge family, bridge family, row family, balance support, cooldown classici.

---

## 6. Personalizzazione (invariata come regole, arricchita dal catalogo)

Continua ad adattarsi per: livello · capacità · fascia età · obiettivi · attrezzatura · limitazioni · standing/seated · feedback · recupero · storico.

Regressioni su limitazioni: usare `simplifiedVariantId` / standing / BW **senza** messaggi medici automatici (solo “preferisci la variante supportata” / skip).

---

## 7. Compatibilità Fase A (checklist B.2)

Ogni nuovo esercizio dovrà dichiarare:

- [ ] `laterality` + eventuali `sideLabels` / `sideSwitchSec`
- [ ] `executionMode` reps | timer
- [ ] `secondsPerRep` o `defaultDurationSec`
- [ ] muscoli → 8 macroaree Progressi
- [ ] imageKey dedicato (o condivisione esplicita solo se posa identica)
- [ ] regressione / progressione ID
- [ ] nessun breaking di pause / resume / storico lati

---

## 8. Validazione professionale — attenzione prioritaria

Esercizi/progressioni da far validare **prima** del claim marketing:

1. `ex-incline-pushup-counter` / `ex-knee-pushup` — carico polsi/spalle, altezza superficie.  
2. `ex-reverse-lunge-support` / `ex-split-squat-support` — ginocchio anteriore, equilibrio.  
3. `ex-db-rdl-light` / `ex-single-leg-rdl-support` — schiena neutra, carico massimo consigliato.  
4. `ex-single-leg-glute-bridge` — lombare vs gluteo.  
5. `ex-side-plank-feet-short` — spalla di appoggio; hold brevi.  
6. `ex-farmer-march-inplace` — carico asimmetrico e pressione pressoria.  
7. `ex-world-greatest-modified` e affondi mobilità — già in Beginner; rivedere ampiezza Intermediate/Advanced.  
8. Press overhead seduto — conflitto con limitazioni spalla (già in note).

---

## 9. Immagini — sintesi

Vedi `docs/new-exercise-images-required.md`.

| Categoria | Conteggio JPG unici |
|-----------|---------------------|
| Nuove da scattare (dopo revisione) | **21** — vedi `docs/new-exercise-images-required.md` |
| Riutilizzo esistente | `thoracic-opener.jpg` copre open-book (nessun scatto extra) |
| Revisione Marina | `docs/phase-b-revision-notes.md` (Pallof elastico, durata, frequenza, tricipiti, full push-up) |

---

## 10. Roadmap Fase B

| Step | Contenuto | Stato |
|------|-----------|-------|
| **B.1** | Analisi + piani sessioni + brief immagini | **Questo documento — in approvazione** |
| **B.2** | Implementazione catalogo + 21 sessioni + laterality + test | Bloccato da approvazione |
| **B.3** | Integrazione JPG Marina + QA browser/device | Dopo scatti |
| Verifiche device Fase A | Laterality/timer/voce su iOS/Android | Restano aperte in parallelo |

**Fase C (musica):** non avviata.

---

## 11. Richiesta ad Marina

1. Approvare o annotare le composizioni in `intermediate-session-plan.md` e `advanced-session-plan.md`.  
2. Confermare l’elenco 18 immagini in `new-exercise-images-required.md` (nomi file JPG).  
3. Solo dopo: autorizzare B.2 (codice).  

Nessun programma esistente è stato modificato in questo step.

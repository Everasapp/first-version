# Fase B — Revisione pre-implementazione (correzioni Marina)

**Data:** 11 dicembre 2026  
**Stato:** progettazione aggiornata — **codice non modificato**  
**pending_professional_validation:** mantenuto su tutti i template Intermediate/Advanced e sui nuovi esercizi

---

## 1. Correzioni esercizi

### 1.1 Pallof press (`ex-pallof-press-hold`)
- **Attrezzatura obbligatoria prevista:** elastico (`bands`) con **ancoraggio laterale stabile** (maniglia/porta/palo solidi a altezza petto).
- Esecuzione: in piedi o semi-affondo, elastico teso di lato, press avanti e **hold anti-rotazione**.
- **Non equivalente:** press frontale con manubrio (rimosso dal brief e dalle alternative).
- **Se non ci sono elastici:** alternativa **stesso obiettivo anti-rotazione / core**:
  - Preferita: `ex-standing-woodchop-light` (rotazione controllata, stesso macro core).
  - Secondaria: hold isometro “mani unite al muro in semi-affondo” **solo** come regressione nominata `ex-anti-rotation-wall-hold` (stesso pattern anti-rotazione, senza carico elastico) — **non** manubrio in press.
- In B.2: aggiungere `bands` a `EquipmentId` del catalogo fitness (già presente nel profilo utente).

### 1.2 Open-book toracico
- L’esercizio catalogo `ex-thoracic-opener` è già: *sul fianco, ginocchia piegate, mani unite → apri il braccio verso soffitto/dietro*.
- **Decisione:** **non** introdurre `ex-open-book-thoracic` come ID separato.
- Advanced sessione 7 usa **`ex-thoracic-opener`** (e seated variant) con densità Advanced.
- **Immagine:** riutilizzare **`thoracic-opener.jpg`** — **0 nuovi scatti**.

### 1.3 Dead bug — differenze tecniche e visive

| Variante | ID | ROM / tecnica | Distinzione visiva obbligatoria |
|----------|-----|---------------|----------------------------------|
| Easy | `ex-dead-bug-easy` (esistente) | Ginocchia restano ~90°; braccio/gamba opposti si allontanano **poco** | Arti vicini al blocco 90° |
| Extended | `ex-dead-bug-extended` | Estensione **ampia** ma arti **non** avvicinano il pavimento (~45–30° dal suolo) | Gambe/braccia chiaramente più lunghe dell’easy, ancora “in aria” |
| Full | `ex-dead-bug-full` | Quasi estensione completa: tallone e mano **vicini al mat** senza perdere contatto lombare | Arti quasi a terra; range massimo controllato |

Regressione: full → extended → easy → `ex-pelvic-tilt`.  
**Mai** sostituire con esercizi di altri gruppi (no woodchop come “equivalente dead bug”).

### 1.4 Push-up completo (Advanced, opzionale)
- Nuovo ID: **`ex-full-pushup`** — piegamento completo (punte dei piedi), solo se capacità adeguata.
- Catena regressione (stesso pattern push / petto-spalle-tricipiti):  
  `ex-full-pushup` → `ex-knee-pushup` → `ex-incline-pushup-counter` → `ex-wall-pushup`.
- In sessione Advanced: **default = knee o incline** secondo profilo; full push-up come **progressione opzionale** (conferma capacità / non dolore / non osteoporosi severa non validata).
- Nessun plyo / clap push-up.

### 1.5 Tricipiti
- Nuovo ID: **`ex-db-triceps-kickback`** — kickback manubrio, torso hinged o seduto supportato.
- Regressione BW: **`ex-triceps-kickback-bodyweight`** (stessa silhouette, senza carico) — può condividere JPG.
- Alternativa stesso gruppo se no manubri / dolore gomito: kickback BW o **chiusura finale controllata** dell’incline/wall push (non sostituire con curl!).
- **Progressi:** in B.2 aggiungere `tricipiti` a `MuscleGroup` e mapparlo alla macroarea **Braccia** (`arms`) insieme a `bicipiti` in `macroAreas.ts`.  
  L’UI resta a 8 macroaree; Braccia aggrega bicipiti + tricipiti.

### 1.6 Regola alternative (muscoli)
Un’alternativa è valida solo se:
1. stesso pattern motorio o stessa catena di progressione, **oppure**
2. stessi muscoli primari (o sottoinsieme),  
e **non** se cambia famiglia (es. spalle ≠ tricipiti isolation; row ≠ pallof; curl ≠ kickback come unico sostituto del push).

---

## 2. Durata personalizzabile (progetto B.2)

### Preferenza profilo + override pre-sessione
Valori:
- `15` | `30` | `45` | `60` | `evera_recommended`

**Evera recommended:** stima da `estimateSessionDurationMin` sul template risolto (livello + laterality + attrezzatura).

Override consentito nella schermata prep **prima** di `confirmReadyStart`, senza alterare una sessione già in corso.

### Come adattare (vincoli duri)
| Consentito | Vietato |
|------------|---------|
| Ridurre n. esercizi main (priorità focus sessione) | Accelerare `secondsPerRep` / metronomo per “fare in tempo” |
| Ridurre serie (es. 3→2→1) | Eliminare recuperi in blocco |
| Accorciare hold **entro range sicuro** documentato | Saltare il **secondo lato** unilaterale/contralaterale |
| Scegliere track standing/seated più compatta | Saltare interamente riscaldamento o defaticamento |
| Proporre “variante breve” esplicita se 15 min incompatibile col template pieno | Inventare durata rimanente quando serve conferma utente |

### Policy per fascia
| Target | Strategia |
|--------|-----------|
| **15 min** | Variante **espressa**: WU 2–3 esercizi (~3–4 min) + 3–4 main prioritari (1 serie, rest minimi ma ≥20–30 s) + CD breve (stretch 1 + breath). Se unilaterali presenti: **entrambi i lati**, eventualmente 1 serie sola. Se ancora incompatibile → messaggio Evera: “Per 15 minuti ti propongo Mobilità breve” (template 10–15). |
| **30 min** | WU completo ridotto (3–4) + main con 1–2 serie + CD essenziale |
| **45 min** | Vicino al template standard Intermediate |
| **60 min** | Template pieno + eventuali serie extra solo se recovery/feedback ok (non automatico post-dolore) |
| **evera_recommended** | Nessun taglio; durata stimata mostrata in prep |

Riscaldamento e defaticamento restano **sempre** presenti in ogni fascia (anche 15 min, in forma ridotta).

---

## 3. Recupero e frequenza

- Griglia già supporta fino a **14 slot/settimana** (`sessionsOnDay` 0|1|2 × 7).
- **Primary** avanza il ciclo 7; **secondary_mobility** no.
- Volume di forza **non** scala linearmente con la frequenza: ad alta frequenza (≥5 primary/sett. o doppie sessioni) il motore privilegia densità moderata, più mobilità, rest non compressi aggressivamente.
- **Seconda sessione giornaliera:** variante breve **10–15 min** mobilità/recupero attivo (sottoinsieme sessione 7 / standing track), non seconda sessione di forza.

---

## 4. Sicurezza e personalizzazione

**Le limitazioni prevalgono sul livello** (anche Advanced).

| Condizione | Comportamento progetto |
|------------|------------------------|
| Limitazioni articolari dichiarate | Forzare regressione catena / skip esercizio / variante seated |
| Mobilità ridotta | ROM ridotto, no 90/90 forzato → figure-four; no WGS ampia |
| Equilibrio ridotto | No SL-RDL / split / full push senza supporto; balance sempre con appoggio |
| Standing vs seated | Track già previsto; priorità preferenza utente |
| Attrezzatura | Senza `bands` → alternativa Pallof; senza DB → BW stessa famiglia; senza mat → seated |
| Feedback dolore / too_hard | Interrompi o regressione; **nessuna** progressione (incluso full push-up) |
| Osteoporosi dichiarata | Evitare flessione/torsione aggressiva del rachide, carico overhead instabile, fall risk (SL senza supporto); preferire bilaterali supportati; hold corti; **pending validation** esplicito |
| Età | Solo priorità composition, non blocco Intermediate/Advanced |

Stato template: **`pending_professional_validation`** invariato.

---

## 5. Impatto immagini

Vedi `docs/new-exercise-images-required.md`.

| Voce | Delta |
|------|-------|
| Rimosso open-book (reuse thoracic-opener) | −1 |
| Aggiunto full push-up | +1 |
| Aggiunto triceps kickback | +1 |
| Pallof ribrief con elastico | stesso file, contenuto aggiornato |
| **Totale nuove JPG** | **21** |

---

## 6. Prossimi passi
1. Approvazione definitiva Marina di questa revisione + elenco 21 immagini.  
2. Solo allora B.2 (codice): catalogo, sessioni, durata, `tricipiti` in Progressi, equipment `bands`.

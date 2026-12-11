# Report — unilaterali hands-free (niente conferma / niente recupero tra i lati)

**Data:** 2026-12-11  
**Bug live:** dopo 10 reps del 1° lato → conferma manuale + recupero 45s prima del 2° lato.

---

## Causa

1. Fine lavoro reps andava in fase **`confirm_reps`** (tap obbligatorio).
2. Solo dopo la conferma partiva il **recupero di programma** — anche quando mancava ancora il secondo lato, oppure subito dopo un solo bout se l’esercizio non esponeva correttamente la sequenza.
3. Tra i lati esisteva inoltre una pausa `side_switch` temporizzata (non adatta al flusso hands-free).

---

## Comportamento corretto (ora)

| Momento | Comportamento |
|---|---|
| 1° lato | Ripetizioni guidate |
| Cambio | Annuncio automatico «Cambio…» → «Via!» → 2° lato **subito** |
| Tra i lati | **Nessun** recupero, **nessuna** conferma |
| Contatore serie | Avanza **solo** dopo entrambi i lati |
| Recupero programma | Solo a serie completa |
| Serie successive / esercizi | Automatici (pausa/riprendi restano) |
| Log | `repsMeasured: false` — conteggio timer non trattato come misura manuale |
| Musica | Continua al cambio lato; stop in recupero; ducking voce invariato |

Alternating / contralateral: **non** usano lo split bilaterale sequenziale.

---

## Test / ship

| Check | Esito |
|---|---|
| Vitest | **71/71** |
| `tsc --noEmit` | OK |
| Musica / Cloudflare Free / onboarding | Non toccati |

---

## Criticità residue

- Esercizi catalogati come **bilaterali** (es. curl a due manubri) restano un solo bout per serie; se in palestra li fai a un braccio, servirebbe una classificazione dedicata.
- QA Safari consigliata su unilaterale reps 2 serie.

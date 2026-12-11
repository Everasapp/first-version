# EverasFit Adaptive Training Engine — Regole di adattamento (2B.2)

Motore **deterministico**, senza API di IA. Da validare professionalmente prima della pubblicazione commerciale.

## Principi

1. Età e fase della vita orientano **priorità e composizione** (esercizi complementari, track standing/seated, blocchi mobilità/equilibrio), non abbassano automaticamente livello o intensità.
2. Livello + capacità + feedback + attrezzatura determinano la difficoltà numerica.
3. Un solo “troppo facile” **non** aumenta nulla in automatico: serve conferma su **un solo asse** (serie **oppure** rip **oppure** carico).
4. Dolore → **interrompi** l’esercizio. `suggestContinueWithLowerLoad = false`.
5. Non inventare limitazioni fisiche basate solo sull’età.

## Composizione concreta (non solo copy)

| Priorità | Effetto tipico |
|----------|----------------|
| Equilibrio / stabilità | Inserimento `ex-single-leg-balance-support` se assente |
| Mobilità | Stretch total body soft in chiusura su sessioni di forza |
| Postura | Blocco postura seduta su Upper Body |
| Salute ossea + forza | Sit-to-stand complementare su Core/balance |
| Autonomia / no mat | Track mobilità standing/seated (sessione 7) |

## Progressione

- Beginner può partire da 1×8, ma non è obbligatorio per ogni esercizio (hold/timer esclusi).
- Assi mutualmente esclusivi per aumento.
- Conferma utente obbligatoria per aumenti significativi.

## Durata

Calcolata da coda risolta: lavoro (rep×tempo o hold), bilaterale, serie, recuperi, cue vocali, transizioni, defaticamento.

## Recupero ad alta frequenza (4–5 gg)

`planUpcomingWorkouts` può inserire un **recovery overlay** (contenuti mobilità) tra sessioni incompatibili **senza avanzare** `nextSessionIndexByLevel`.

## File

- `adaptation/priorities.ts`, `rules.ts`, `compose.ts`, `apply.ts`
- `duration.ts`, `schedule.ts`, `recovery.ts`, `rotation.ts`

# Calisthenics e skill – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Esercizi di calisthenics (sbarra, parallele, paralleline, anelli), skill con scale di progressione, propedeutiche e potenziamento, figure SVG disegnate, integrazione nella scheda generata e nel catalogo.

**Architecture:** Dati statici tipizzati in `src/data/calisthenics.ts` (esercizi nuovi nello stesso tipo `Esercizio`, più la definizione delle skill). Le figure sono un manichino SVG parametrico (`src/components/Manichino.tsx`) disegnato da pose ad angoli articolari (`src/data/pose.ts`). Il generatore aggiunge un blocco skill in testa alle sedute e un bonus agli esercizi di calisthenics quando la dotazione include il corpo libero. I livelli raggiunti nelle skill stanno in `impostazioni` (chiave `livelliSkill`), nessuna nuova versione Dexie.

**Tech Stack:** React 18, TypeScript, Tailwind, Dexie 4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-10-calisthenics-design.md`

## Global Constraints
- Tutto il testo in italiano; per esercizi e skill anche `nomeEn` col nome d'uso internazionale (es. "Tuck front lever").
- Nessun testo copiato da libri o siti: contenuti riscritti, fonti citate nella pagina Fonti.
- Nessuna immagine dal web per gli esercizi nuovi; nessuna nuova rete.
- Schema Dexie invariato (`version(1)`); backup: il validatore deve accettare la nuova chiave `livelliSkill` in `impostazioni` (oggetto `Record<SkillId, number>`).
- Massimo 2 skill nel profilo. Test iniziale: ultimo passo tenuto ≥ 5 s (dinamiche: ≥ 1 ripetizione pulita).
- Avanzamento: isometrici 3 serie all'obiettivo massimo (es. 3 × 15 s se la prescrizione è 10–15 s); dinamici 3 serie al massimo del range. Alla condizione raggiunta l'app **propone** il passo successivo, non lo impone.
- Zone d'infortunio: un passo o un esercizio con una zona dichiarata è escluso; se il passo corrente di una skill è escluso, la skill viene saltata con un avviso nella scheda.
- Grafica coerente con il tema (vetro, pillole) e layout desktop esistente; touch target ≥ 44px.
- Il profilo vecchio senza i campi nuovi deve continuare a funzionare (campi opzionali).

## Review Focus
1. Profilo con solo "Corpo libero" e senza sbarra/anelli/parallele → niente esercizi che richiedono attrezzi non posseduti (es. niente front lever senza sbarra o anelli; verticale, planche su pavimento, pistol, L-sit a terra sì).
2. Skill scelta + infortunio a polso/gomito/spalla → passi esclusi e avviso chiaro, nessun crash, nessuna seduta vuota.
3. Utente che sceglie una skill al livello 0 (non tiene nemmeno il primo passo) → parte dalle propedeutiche, non dal primo passo della skill.
4. Settimana di scarico (settimana 5) → il blocco skill resta ma con volume ridotto e senza proposta di avanzamento.
5. Backup vecchi senza `livelliSkill` / profili vecchi senza `skill` → importazione e generazione funzionano.

---

### Task 1: Dati – esercizi di calisthenics e skill
**Files:** Modify `src/types.ts`, `src/data/esercizi.ts`, `src/lib/prescrizione.ts`. Create `src/data/calisthenics.ts`, `src/data/calisthenics.test.ts`.

**Interfaces – Produces:**
```ts
// types.ts
export type Attrezzo = ... | 'sbarra' | 'parallele' | 'paralleline' | 'anelli'
export type Dotazione = ... | 'sbarra' | 'parallele' | 'paralleline' | 'anelli'
export type SkillId = 'planche' | 'front_lever' | 'back_lever' | 'verticale' | 'l_sit' | 'muscle_up' | 'bandiera' | 'pistol_squat'
// Esercizio gets optional: isometrico?: boolean; posa?: string /* id in pose.ts */; attrezziAlternativi?: Attrezzo[] /* es. tuck front lever: sbarra o anelli */; calisthenics?: boolean; errori?: string[]; sicurezza?: string[]
// Profilo gets optional: skill?: SkillId[]
// calisthenics.ts
export const ESERCIZI_CALI: Esercizio[]
export interface PassoSkill { esercizioId: string; obiettivo: { tipo: 'secondi' | 'ripetizioni'; min: number; max: number } }
export interface Skill { id: SkillId; nome: string; nomeEn: string; descrizione: string; attrezzi: Attrezzo[][] /* alternative: almeno uno dei gruppi */; zone: Zona[]; passi: PassoSkill[]; propedeutiche: string[] /* esercizioId */; potenziamento: string[]; livelloMinimo: Livello }
export const SKILL: Record<SkillId, Skill>
export const RIMAPPA_ATTREZZO: Record<string, Attrezzo> // id esercizi esistenti (Pullups, Chin-Up, Parallel_Bar_Dip, Ring_Dips, Muscle_Up, ...) -> nuovo attrezzo
```
- [ ] Step 1: test di integrità (`calisthenics.test.ts`): ogni `SKILL` ha ≥ 4 passi (bandiera e muscle-up ≥ 4, verticale ≥ 6 includendo muro→libera→piegamenti in verticale), ogni id referenziato esiste in `ESERCIZI` (dopo l'unione), nessun id duplicato, ogni esercizio nuovo ha `posa`, `istruzioni` ≥ 3, `errori` ≥ 2, `sicurezza` ≥ 1, `zone` non vuote, `primari` non vuoti con id muscolo validi (`MUSCOLI`), `calisthenics: true`; ogni passo isometrico ha esercizio `isometrico: true`; `RIMAPPA_ATTREZZO` punta a id esistenti.
- [ ] Step 2: scrivi i dati. Skill minime: planche (lean → tuck → advanced tuck → straddle → full, propedeutiche: planche lean, pseudo planche push-up, rinforzo polsi, support hold; potenziamento: dip, pike push-up, hollow body), front lever (tuck → adv tuck → one leg → straddle → full; prop: hollow body, scapular pull-up, active hang; pot: trazioni, rematore agli anelli/australian row, front lever raise/negativo), back lever (skin the cat, german hang, tuck → adv tuck → straddle → full), verticale (wall plank/pike hold, verticale al muro petto al muro, kick-up, verticale libera, verticale a muro piegamenti → handstand push-up), L-sit (tuck sit → one leg → L-sit → V-sit; paralleline o pavimento), muscle-up (trazioni esplosive al petto, transizione sulla sbarra bassa, dip in sospensione dritta, negativa, muscle-up), bandiera (supporto laterale, tuck flag, straddle flag, full), pistol squat (box pistol, pistol con appoggio, pistol). Aggiungi esercizi base: rematore agli anelli, support hold parallele/anelli, ring dip, ring push-up, australian row, dead hang, active hang, hollow body hold, arch hold, pike push-up, archer push-up, archer pull-up, L-hang, tuck hang raise, ecc. Fonti da citare (riscrittura, non copia): NSCA, ACSM 2009, Schoenfeld; letteratura/pratica di allenamento ginnico per le progressioni.
- [ ] Step 3: `esercizi.ts` unisce `ESERCIZI_CALI` all'elenco e applica `RIMAPPA_ATTREZZO`; `inSecondi` usa `isometrico` quando presente.
- [ ] Step 4: `npx vitest run` verde (aggiorna test esistenti che contano gli esercizi). Commit `feat(cali): esercizi e skill di calisthenics`.

### Task 2: Figure – manichino SVG e pose
**Files:** Create `src/components/Manichino.tsx`, `src/components/Manichino.test.tsx`, `src/data/pose.ts`, `src/data/pose.test.ts`. Modify `src/components/AnimazioneEsercizio.tsx`, `src/components/Sagoma.tsx` (o dove il catalogo disegna le anteprime), `src/pages/Esercizio.tsx`.

**Interfaces – Produces:**
```ts
export interface Posa { attrezzo?: 'sbarra' | 'parallele' | 'paralleline' | 'anelli' | 'pavimento' | 'muro' | 'sbarra_bassa'; fotogrammi: Fotogramma[] /* 1 o 2 */ }
export interface Fotogramma { bacino: { x: number; y: number }; tronco: number; collo: number; spallaS: number; gomitoS: number; spallaD: number; gomitoD: number; ancaS: number; ginocchioS: number; ancaD: number; ginocchioD: number /* gradi */ }
export const POSE: Record<string, Posa>
export default function Manichino(props: { posa: string; muscoli?: { primari: string[]; secondari: string[] }; animato?: boolean; className?: string; titolo: string })
```
- [ ] Step 1: test: ogni `posa` usata da un esercizio esiste in `POSE`; ogni fotogramma tiene il corpo dentro il viewBox (calcolo cinematico diretto); `Manichino` rende `<svg role="img" aria-label={titolo}>` e, con `animato`, alterna i fotogrammi (rispetta `prefers-reduced-motion`: niente animazione).
- [ ] Step 2: implementa la cinematica (segmenti con lunghezze proporzionali), il disegno dei segmenti come forme arrotondate (stile figura anatomica stilizzata, non stick figure), l'attrezzo (sbarra, anelli con cinghie, parallele, paralleline, muro, pavimento) e la colorazione dei muscoli primari (colore pieno) e secondari (tenue) sui segmenti corrispondenti, con legenda.
- [ ] Step 3: pose per tutti gli esercizi nuovi. Le posizioni devono essere riconoscibili (es. tuck front lever: corpo orizzontale sotto la sbarra, braccia tese, ginocchia al petto).
- [ ] Step 4: integrazione: dove un esercizio non ha `immagini` ma ha `posa`, `AnimazioneEsercizio`, le anteprime del catalogo e la pagina Esercizio usano `Manichino`. Mostra anche `errori` e `sicurezza` nella pagina Esercizio se presenti.
- [ ] Step 5: test verdi, build verde; screenshot di 6 pose in `/private/tmp/claude-501/s/077696480776/scratchpad/screens-cali/`. Commit.

### Task 3: Profilo – dotazione calisthenics, skill e test iniziale
**Files:** Modify `src/pages/Profilo.tsx`, `src/lib/db.ts` (helper), `src/lib/backup.ts` (+test), `src/pages/Profilo.test.tsx`. Create `src/lib/skill.ts`, `src/lib/skill.test.ts`, `src/components/TestSkill.tsx`.

**Interfaces – Produces:**
```ts
export type LivelliSkill = Partial<Record<SkillId, number>> // indice del passo corrente; -1 = propedeutiche
export async function leggiLivelliSkill(): Promise<LivelliSkill>
export async function salvaLivelloSkill(id: SkillId, passo: number): Promise<void>
export function skillDisponibili(p: Profilo): { skill: Skill; motivo?: string }[] // motivo se non fattibile (attrezzi mancanti / infortunio)
```
- [ ] Step 1: test: `skillDisponibili` (front lever senza sbarra né anelli → motivo "Serve una sbarra o gli anelli"; planche con infortunio al polso → motivo con zona); profilo con più di 2 skill rifiutato da `validaProfilo`; backup round-trip di `livelliSkill`, valore malformato rifiutato.
- [ ] Step 2: Profilo: nuove voci dotazione "Sbarra per trazioni", "Parallele", "Paralleline", "Anelli"; sezione "Skill da imparare" (max 2, quelle non disponibili disabilitate con il motivo). Alla scelta di una skill senza livello salvato si apre `TestSkill`: elenco dei passi con la figura piccola, domanda "Qual è l'ultimo passo che tieni per almeno 5 secondi?" (dinamiche: "che fai per almeno 1 ripetizione pulita"), più "Nessuno ancora" (→ -1).
- [ ] Step 3: test verdi. Commit.

### Task 4: Generatore – prevalenza calisthenics, blocco skill, avanzamento
**Files:** Modify `src/lib/generatore.ts` (+test), `src/lib/progressione.ts` (+test), `src/pages/Allenamento.tsx`, `src/pages/Scheda.tsx`. Use `src/lib/skill.ts`.

**Interfaces – Produces:**
```ts
// generatore: generaPiano(p, es, seed?, livelli?: LivelliSkill)
// Prescrizione gets optional: skill?: SkillId; ruolo?: 'skill' | 'propedeutica' | 'potenziamento'
export function bloccoSkill(skill: Skill, passo: number, p: Profilo, settimana: number): Prescrizione[]
export function valutaAvanzamento(skill: Skill, passo: number, serie: SerieLog[]): 'avanza' | 'resta'
```
- [ ] Step 1: test generatore:
  - dotazione `['corpo_libero','sbarra','parallele']` → ≥ 70% degli esercizi principali di spinta/tirata sono `calisthenics` e nessuno usa attrezzi assenti;
  - `['palestra','corpo_libero']` → spinte e tirate a corpo libero preferite tra quelle a corpo libero (`calisthenics` prima di altri corpo_libero), la palestra resta per le gambe;
  - skill `front_lever` livello 1 → ogni seduta con tirate (o almeno 2 sedute/settimana) inizia con: passo corrente (3–4 serie, isometrico 10–15 s, recupero 120–180 s), 1 propedeutica, 1 potenziamento nella parte principale; durata totale rispettata;
  - livello -1 → solo propedeutiche + potenziamento;
  - settimana 5 → blocco skill con serie dimezzate;
  - due skill → distribuite su sedute diverse o in blocchi brevi, mai oltre la durata;
  - infortunio che esclude il passo → skill saltata con avviso.
- [ ] Step 2: implementa. Le spiegazioni del piano (`spiegazioni`) includono una riga per skill ("Front lever: lavori su Tuck front lever, obiettivo 3 × 15 s").
- [ ] Step 3: `valutaAvanzamento` + UI: alla fine della seduta, se `avanza`, la schermata finale mostra "Hai superato Tuck front lever! Passare ad Advanced tuck?" con Sì / Non ancora; Sì → `salvaLivelloSkill` e rigenera solo le prescrizioni del blocco skill nel piano attivo (o la prossima generazione le usa: scegli il più semplice e coerente, documentalo). In Scheda il blocco skill è etichettato "Skill".
- [ ] Step 4: test verdi. Commit.

### Task 5: Catalogo calisthenics, Fonti e guida
**Files:** Modify `src/pages/Catalogo.tsx`, `src/pages/Home.tsx` (card gruppo), `src/pages/Fonti.tsx`, `docs/GUIDA.md`. Create `src/pages/Skill.tsx` (rotta `/skill/:id`), test.
- [ ] Step 1: Catalogo: filtro/sezione "Calisthenics" (esercizi con `calisthenics: true`) e card delle skill; Home: card "Calisthenics" tra i gruppi muscolari.
- [ ] Step 2: pagina Skill: descrizione, attrezzi, scala dei passi con figure e obiettivi, propedeutiche, potenziamento, il tuo livello attuale (se presente) con "Rifai il test".
- [ ] Step 3: Fonti aggiornate; GUIDA.md sezione "Calisthenics e skill".
- [ ] Step 4: test verdi, build verde. Commit.

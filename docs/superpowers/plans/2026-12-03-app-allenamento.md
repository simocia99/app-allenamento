# App Allenamento – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA personale in italiano (catalogo ~876 esercizi con mappa anatomica e biomeccanica, profilo, generatore di schede, registro allenamenti, progressi con foto, backup, offline).

**Architecture:** SPA statica React su GitHub Pages; dati esercizi pre-elaborati a build time in un JSON (script Node che unisce free-exercise-db + traduzioni + regole di classificazione); logica pura (calcoli, generatore) in `src/lib` testata con Vitest; dati utente in IndexedDB (Dexie); service worker Workbox per offline e cache immagini.

**Tech Stack:** Vite 6, React 18, TypeScript, Tailwind 3, React Router (HashRouter), Dexie 4, Recharts, JSZip, vite-plugin-pwa, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-app-allenamento-design.md`

## Global Constraints
- Tutta l'interfaccia e i contenuti in italiano.
- Nessuna chiamata di rete tranne le immagini da `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/<path>`; nessun analytics.
- Dati utente solo in IndexedDB; `navigator.storage.persist()` richiesto al primo avvio.
- Nessun testo copiato dal Prometheus: solo rielaborazioni.
- Volume serie/gruppo/settimana: principiante 8–10, intermedio 10–16, avanzato 14–20.
- Mifflin-St Jeor: 10·kg + 6,25·cm − 5·età + 5 (M) / − 161 (F). Fattori attività 1,2 / 1,375 / 1,55 / 1,725 / 1,9.
- Calorie: massa +10%, dimagrimento −20%, ricomposizione 0%, forza +5% del TDEE. Proteine g/kg: massa 2,0; dimagrimento 2,2; ricomposizione 2,0; forza 1,8.
- Deload alla settimana 5 (mesociclo di 5 settimane): −50% serie.
- `robots.txt` Disallow all + `<meta name="robots" content="noindex">`.
- Stile: tema scuro, alto contrasto, bottoni ≥44px, leggibile in palestra.

## Review Focus
1. Profilo con infortuni multipli + solo corpo libero → il generatore produce comunque una scheda completa per ogni seduta (≥3 esercizi) e mostra un avviso; nessun esercizio escluso compare. (Test in Task 6.)
2. Profilo incompleto / valori fuori range (età 0, altezza 0, peso vuoto) → i calcoli non producono NaN/Infinity; il form blocca il salvataggio con messaggio. (Test in Task 5.)
3. Esercizio senza immagini o senza `mechanic`/`equipment` nel sorgente → classificazione con fallback, la pagina dettaglio non va in errore. (Test in Task 2.)
4. Import di un backup corrotto o di una versione diversa → messaggio chiaro, i dati esistenti non vengono toccati. (Test in Task 9.)
5. Sedute saltate / scheda rigenerata a metà → la posizione nella scheda dipende dalle sedute completate del piano attivo; lo storico vecchio resta. (Test in Task 6.)

---

### Task 1: Agente personal-trainer + scaffolding progetto
**Files:** Create `~/.claude/agents/personal-trainer.md`; `package.json`, `vite.config.ts`, `tailwind.config.js`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/types.ts`, `public/robots.txt`.
**Interfaces – Produces (`src/types.ts`):**
```ts
type Gruppo='petto'|'dorso'|'spalle'|'bicipiti'|'tricipiti'|'avambracci'|'addome'|'lombari'|'glutei'|'quadricipiti'|'femorali'|'polpacci'|'adduttori'|'abduttori'|'collo'|'cardio'|'mobilita';
type Pattern='spinta_orizzontale'|'spinta_verticale'|'tirata_orizzontale'|'tirata_verticale'|'squat'|'hinge'|'affondo'|'core'|'isolamento'|'pliometria'|'olimpico'|'trasporto'|'cardio'|'mobilita';
type Zona='spalla'|'gomito'|'polso'|'schiena_bassa'|'anca'|'ginocchio'|'caviglia'|'collo';
type Attrezzo='bilanciere'|'manubri'|'cavi'|'macchine'|'kettlebell'|'elastici'|'corpo_libero'|'palla_medica'|'fitball'|'foam_roller'|'bilanciere_ez'|'altro';
type Livello='principiante'|'intermedio'|'avanzato';
interface Esercizio{id:string;nome:string;nomeEn:string;istruzioni:string[];gruppo:Gruppo;primari:string[];secondari:string[];attrezzo:Attrezzo;livello:Livello;multiarticolare:boolean;categoria:string;pattern:Pattern;zone:Zona[];immagini:string[]}
type Obiettivo='massa'|'dimagrimento'|'ricomposizione'|'forza';
type Dotazione='palestra'|'manubri'|'corpo_libero'|'elastici'|'kettlebell';
type Attivita='sedentario'|'leggero'|'moderato'|'attivo'|'molto_attivo';
interface Profilo{sesso:'M'|'F';eta:number;altezzaCm:number;pesoKg:number;obiettivo:Obiettivo;esperienza:Livello;giorni:2|3|4|5|6;durataMin:number;dotazione:Dotazione[];infortuni:Zona[];attivita:Attivita}
```
(`primari/secondari` = id muscolo free-exercise-db, es. `'lats'`.)
- [ ] Write the agent file (frontmatter `name: personal-trainer`, `model: opus`, description in English; body in Italian like the MassoLab agents: role, competences, sources, method, coordination, "non fa diagnosi").
- [ ] `git init`, `npm create vite` (react-ts), install deps, Tailwind, Vitest; HashRouter shell with bottom nav: Esercizi · Scheda · Allenamento · Progressi · Profilo.
- [ ] Verify: `npm run build` and `npx vitest run` exit 0. Commit.

### Task 2: Pipeline dati esercizi (classificazione)
**Files:** Create `scripts/source/exercises.json` (download), `scripts/classify.ts`, `scripts/build-exercises.ts`, `src/data/exercises.it.json` (generated), `src/data/muscoli.ts`; Test `scripts/classify.test.ts`.
**Interfaces – Produces:** `classify(src: SourceExercise): {gruppo,pattern,zone,attrezzo,livello,multiarticolare}`; `MUSCOLI: Record<string,{it:string; anatomici:string[]; regione:RegioneId[]}>` in `src/data/muscoli.ts`; `npm run data` builds the JSON, reading `scripts/translations/*.json` (`Record<id,{nome:string;istruzioni:string[]}>`) and falling back to English when missing.
Rules: `gruppo` from first primary muscle (`lats|middle back|traps`→dorso, `lower back`→lombari, `abdominals`→addome, ...); category `cardio`→cardio, `stretching`→mobilita. `pattern` from name keywords + force + primary (e.g. /squat|leg press|hack/→squat; /deadlift|good morning|hip thrust|bridge|swing/→hinge; /lunge|split squat|step-?up/→affondo; /pull-?up|chin|pulldown/→tirata_verticale; /row/→tirata_orizzontale; /bench|push-?up|dip|fly/ chest→spinta_orizzontale; /press/ shoulders→spinta_verticale; /clean|snatch|jerk/→olimpico; plyometrics→pliometria; /carry|walk/ strongman→trasporto; else isolamento). `zone` from pattern (squat/affondo→ginocchio,anca; hinge→schiena_bassa,anca; spinta_verticale→spalla; spinta_orizzontale→spalla,gomito; tirata_*→spalla,gomito; olimpico→schiena_bassa,spalla,polso,ginocchio; pliometria→ginocchio,caviglia) plus muscle (forearms→polso, neck→collo, calves→caviglia, triceps/biceps→gomito).
- [ ] Tests: `Barbell Squat`→{gruppo:'quadricipiti',pattern:'squat'} and zone include 'ginocchio'; `Wide-Grip Lat Pulldown`→tirata_verticale/dorso; `Romanian Deadlift`→hinge, zone include 'schiena_bassa'; source with `equipment:null, mechanic:null, images:[]`→attrezzo 'altro', multiarticolare false, no throw; stretching→gruppo 'mobilita'.
- [ ] Run fail → implement → pass. Run `npm run data`, check 876 entries and every `gruppo`/`pattern` valid. Commit.

### Task 3: Traduzione italiana (contenuti)
**Files:** Create `scripts/translations/it-01.json` … `it-07.json` (~125 id each).
- [ ] Split source ids into 7 batches; translate `name` + `instructions` into natural Italian gym terminology (e.g. "Panca piana con bilanciere", "Rematore con manubrio"), keyed by id. Parallel subagents (Sonnet), each one batch.
- [ ] Validate: script checks every id covered once, `istruzioni.length` equals source length. `npm run data`. Commit.

### Task 4: Base biomeccanica dal Prometheus
**Files:** Create `docs/biomeccanica.md`, `src/data/biomeccanica.it.ts`; Test `src/data/biomeccanica.test.ts`.
**Interfaces – Produces:** `BIO_GRUPPI: Record<Gruppo,{muscoli:{nome:string;azione:string;articolazione:string}[];note:string}>`, `BIO_PATTERN: Record<Pattern,{articolazioni:string[];piano:string;descrizione:string;errori:string[];sicurezza:string[]}>`.
- [ ] Extract text of the locomotor-system volume locally (pypdf/pdftotext into scratchpad, never committed); study with the user's `Riassunto_anatomico_muscoli_articolazioni.md`; write the content rewritten in own words.
- [ ] Test: every `Gruppo` and every `Pattern` has an entry with non-empty fields. Pass. Personal-trainer agent reviews; apply corrections. Commit.

### Task 5: Profilo e calcoli
**Files:** Create `src/lib/calcoli.ts`, `src/lib/db.ts`, `src/pages/Profilo.tsx`; Test `src/lib/calcoli.test.ts`.
**Interfaces – Produces:** `bmi(kg,cm):number`, `bmr(p:Profilo):number`, `tdee(p):number`, `obiettivoCalorico(p):{kcal:number;proteineG:number;nota:string}`, `validaProfilo(p:Partial<Profilo>):string[]` (error messages, empty = valid). `db` (Dexie) tables: `profilo` (key 'me'), `piani`, `sedute`, `pesate`, `foto`, `impostazioni`.
- [ ] Tests: M 30y 180cm 80kg → bmr 1780; F 30y 165cm 60kg → bmr 1320.25; tdee moderato = bmr·1,55; massa → kcal = round(tdee·1,10), proteine 160 g at 80 kg; bmi(80,180)=24,7 (1 decimal); `validaProfilo({eta:0,altezzaCm:0})` returns ≥2 errors; `bmi(80,0)` does not return Infinity (returns NaN-safe 0 guarded by validation).
- [ ] Implement, pass. Profilo page: form + summary cards (BMI, BMR, TDEE, kcal, proteine) with "stime" disclaimer; saves to Dexie; also records a `pesate` entry when weight changes. Commit.

### Task 6: Generatore di schede
**Files:** Create `src/lib/generatore.ts`, `src/lib/progressione.ts`; Test `src/lib/generatore.test.ts`, `src/lib/progressione.test.ts`.
**Interfaces – Produces:**
```ts
interface Prescrizione{esercizioId:string;serie:number;ripMin:number;ripMax:number;rir:number;recuperoSec:number;nota?:string}
interface SedutaTpl{nome:string;focus:Gruppo[];esercizi:Prescrizione[];cardio?:{tipo:string;minuti:number;intensita:string}}
interface Piano{id:string;creatoIl:string;profilo:Profilo;split:string;settimane:5;sedute:SedutaTpl[];spiegazioni:{testo:string;fonte:string}[];avvisi:string[];attivo:boolean}
generaPiano(p:Profilo, es:Esercizio[], seed?:number):Piano
alternative(e:Esercizio, p:Profilo, es:Esercizio[]):Esercizio[]
posizione(piano:Piano, seduteCompletate:number):{settimana:number;indiceSeduta:number;deload:boolean}
prescrizioneSettimana(pr:Prescrizione, settimana:number):Prescrizione   // week 5 = deload
prossimoCarico(storico:{kg:number;rip:number;rir:number}[], pr:Prescrizione):{kg:number;motivo:string}
```
Split per spec §7. Filters: attrezzo ∈ dotazione (palestra = all; manubri = manubri+corpo_libero; corpo_libero = corpo_libero; elastici; kettlebell); livello ≤ esperienza; zone ∩ infortuni = ∅; exclude mobilita/cardio from main lifts; multiarticolari first. Weekly sets per gruppo within the volume range for esperienza (dimagrimento ×0,8). Rep/rest/RIR per obiettivo from spec §7. Dimagrimento adds cardio (20 min in coda + note "8–10k passi").
- [ ] Tests: for each obiettivo × giorni 2..6 × dotazione ['palestra'],['corpo_libero'] → `sedute.length===giorni`, each seduta ≥3 esercizi, no duplicated id within a seduta; weekly sets for petto/dorso/quadricipiti within range; infortuni ['spalla','ginocchio','schiena_bassa'] + corpo_libero → no exercise with those zone and `avvisi.length>0`; forza → compound ripMax ≤6; dimagrimento → cardio present; `posizione(piano, 0)`→sett 1 seduta 0, `posizione` with giorni=3 and 13 completed → sett 5 deload true; `prescrizioneSettimana(pr,5).serie === Math.max(1,Math.round(pr.serie/2))`; `prossimoCarico` all sets at ripMax with rir ≥ target → +2,5 kg (or +5% if kg ≥ 100), else same kg; deterministic with same seed.
- [ ] Implement, pass. Personal-trainer review of rules. Commit.

### Task 7: Mappa anatomica + catalogo + dettaglio esercizio
**Files:** Create `src/components/MappaCorpo.tsx`, `src/components/AnimazioneEsercizio.tsx`, `src/pages/Catalogo.tsx`, `src/pages/Esercizio.tsx`; Test `src/components/MappaCorpo.test.tsx`.
**Interfaces – Produces:** `<MappaCorpo primari={string[]} secondari={string[]} onRegione?={(r:RegioneId)=>void} />` (front+back SVG, regions with `data-regione`), `<AnimazioneEsercizio immagini={string[]} />` (crossfade 0↔1 every 1.2 s, placeholder if none), `imgUrl(path)`.
- [ ] Test: rendering with primari ['chest'] marks region `pettorale` with class `primario`; secondari ['triceps'] marks `tricipite` `secondario`.
- [ ] Catalog: gruppo chips, search (it+en), filters attrezzo/livello/categoria, tap on body map filters. Detail: animation, map, istruzioni, BIO_PATTERN + BIO_GRUPPI card, alternative list, "Fonti". Verify in browser at mobile size. Commit.

### Task 8: Scheda e modalità allenamento
**Files:** Create `src/pages/Scheda.tsx`, `src/pages/Allenamento.tsx`, `src/components/TimerRecupero.tsx`.
**Interfaces – Consumes:** Task 6 API, `db.piani`, `db.sedute` (`{id,pianoId,data,settimana,indiceSeduta,serie:{esercizioId,kg,rip,rir}[],completata}`).
- [ ] Scheda: generate/regenerate (old plan `attivo:false`), show week/sessions with spiegazioni+fonti and avvisi; swap exercise via `alternative`.
- [ ] Allenamento: next session from `posizione`, warm-up sets for the first exercise, set logging with suggested kg (`prossimoCarico`), rest timer with vibration, finish → saved. Browser check full flow. Commit.

### Task 9: Progressi, foto, backup
**Files:** Create `src/pages/Progressi.tsx`, `src/lib/foto.ts`, `src/lib/backup.ts`; Test `src/lib/backup.test.ts`.
**Interfaces – Produces:** `ridimensiona(file:Blob, max=1280):Promise<Blob>`, `esportaBackup(conFoto:boolean):Promise<Blob>` (zip: `dati.json` {versione:1,...tables}, `foto/<id>.jpg`), `importaBackup(zip:Blob):Promise<{ok:true}|{ok:false;errore:string}>` (validates before clearing tables; transactional).
- [ ] Tests (fake-indexeddb): export→import roundtrip restores tables; import of non-zip / `versione:99` returns `ok:false` and existing data unchanged.
- [ ] Progressi: weight chart, e1RM (Epley kg·(1+rip/30)) per exercise, weekly sets per gruppo, storico sedute, foto (fronte/lato/retro, data) with side-by-side compare. Commit.

### Task 10: PWA offline, Fonti, pubblicazione
**Files:** Modify `vite.config.ts`; Create `src/pages/Fonti.tsx`, `src/lib/offline.ts`, `.github/workflows/deploy.yml`, `docs/GUIDA.md`.
- [ ] VitePWA: precache app shell + JSON; runtime CacheFirst for jsdelivr images (cache `immagini-esercizi`, max 2000 entries). `scaricaImmagini(paths:string[], onProgress)` used by "Scarica la mia scheda"/"Scarica tutto il catalogo". Manifest it, icons, `base: './'`.
- [ ] Fonti page listing spec §8 sources. GitHub Actions deploy to Pages; GUIDA.md: how to create repo, enable Pages, install on iPhone (Condividi → Aggiungi a Home), backup.
- [ ] Verify: `npm run build && npx vite preview`, offline reload works, Lighthouse PWA installable. Final whole-project review. Commit.

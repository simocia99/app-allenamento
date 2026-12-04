# Dati Apple Watch con un tocco – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un Comando Rapido iOS copia negli appunti i dati del Watch a fine allenamento; nell'app un tocco su "Importa dati dal Watch" li aggancia alla seduta appena completata e aggiorna il peso.

**Architecture:** Parser puro e tollerante (`src/lib/watch.ts`) + funzione di importazione su Dexie (campo opzionale `SedutaLog.watch`, nessuna nuova versione del DB). Un componente `ImportaWatch` legge gli appunti (fallback: incolla manuale) ed è usato in Home, schermata di fine allenamento e Impostazioni. Pagina `/guida-watch` con le istruzioni per creare il Comando.

**Tech Stack:** React 18, TypeScript, Dexie 4, recharts, Vitest + Testing Library + fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-12-04-dati-apple-watch-design.md`

**Ruling (controller):** lo spec propone liste grezze di campioni (`battito=72;80;…`). Comandi Rapidi ha l'azione "Calcola statistiche", quindi il Comando invierà già i valori aggregati, più semplice da costruire a mano. Il parser accetta **entrambe** le forme: chiavi aggregate (`fc_media`, `fc_max`, `fc_min`, `campioni`, `kcal`) e liste (`battito`, `kcal` con più valori → somma). Costo se sbagliato: nessuno, le liste restano supportate.

## Global Constraints
- Tutto il testo UI in italiano. Nessuna nuova rete: niente fetch, dati solo sul dispositivo.
- Nessuna modifica allo schema Dexie (resta `version(1)`); `watch` è un campo opzionale non indicizzato.
- Il backup deve esportare/importare `watch` e rifiutare un `watch` malformato (non oggetto o campi numerici non numerici).
- Grafica coerente con il tema attuale (classi esistenti in `src/index.css`/Tailwind: vetro, pillole, `titolo-pagina`, bottoni `primario`). Touch target ≥ 44px.
- Numeri con virgola o punto; unità ignorate (`bpm`, `kcal`, `kg`, `count/min`, `battiti/min`).
- Non diagnosticare: i dati cardiaci sono informativi.

## Review Focus
1. Testo incollato con a capo Windows/`\r`, spazi, maiuscole nelle chiavi, `:` invece di `=` → deve funzionare.
2. Appunti senza intestazione o con testo qualsiasi → errore chiaro, nulla scritto nel DB.
3. Nessuna seduta completata entro ±4 ore da `fine` → nessun aggancio automatico; l'utente sceglie una seduta dall'elenco (ultime 10 completate) oppure annulla.
4. Importare due volte lo stesso testo → sovrascrive `watch` della stessa seduta, non duplica la pesata (regola esatta nel Task 1, Step 4).
5. `navigator.clipboard.readText` assente o rifiutato (permesso negato, Safari) → compare il campo "Incolla qui" senza crash.

---

### Task 1: Parser, importazione e backup

**Files:**
- Create: `src/lib/watch.ts`, `src/lib/watch.test.ts`
- Modify: `src/lib/db.ts` (tipo `SedutaLog`), `src/lib/backup.ts` (validatore `sedute`), `src/lib/backup.test.ts`

**Interfaces – Produces:**
```ts
export interface DatiWatch { fcMedia: number | null; fcMax: number | null; fcMin: number | null; kcal: number | null; campioni: number | null; peso: number | null; fine: string | null /* ISO */ }
export type EsitoParse = { ok: true; dati: DatiWatch } | { ok: false; errore: string }
export function parseWatch(testo: string): EsitoParse
export interface WatchSeduta { fcMedia: number | null; fcMax: number | null; fcMin: number | null; kcal: number | null; campioni: number | null; fine: string; importatoIl: string }
// in db.ts: SedutaLog gets `watch?: WatchSeduta`
export function trovaSeduta(sedute: SedutaLog[], fine: Date): SedutaLog | null // completata, |data - fine| <= 4h, più vicina
export type EsitoImport = { ok: true; sedutaId: string; pesoAggiunto: boolean } | { ok: false; errore: string } | { ok: false; scegli: SedutaLog[] }
export async function importaWatch(testo: string, opz?: { ora?: Date; sedutaId?: string }): Promise<EsitoImport>
export const ESEMPIO_WATCH: string // testo d'esempio valido, usato da "Prova importazione"
```

- [ ] **Step 1: test del parser** (`watch.test.ts`)
  - Testo con `ALLENAMENTO-WATCH v1`, `fine=2026-12-04T10:32:00+01:00`, `fc_media=128,4 bpm`, `fc_max=171`, `fc_min=88`, `campioni=412`, `kcal=356,7 kcal`, `peso=80,2 kg` → `ok`, valori numerici esatti, `fine` ISO.
  - Intestazione in minuscolo, separatore `:`, righe con `\r\n`, spazi attorno → stesso risultato.
  - Forma a liste: `battito=72;80;95` → fcMedia 82,33… (arrotondare a 1 decimale: 82.3), fcMax 95, fcMin 72, campioni 3; `kcal=1,2; 3,4` → 4.6. Valori anche su righe successive alla chiave (una per riga) finché non arriva un'altra `chiave=` → raccolti.
  - Data mancante → `fine: null`; data non valida → `fine: null` (non errore).
  - Senza intestazione → `{ ok:false, errore: 'Negli appunti non ci sono dati del Watch. Esegui prima il Comando "Dati allenamento".' }` (copy esatta).
  - Intestazione presente ma nessun valore utile → `{ ok:false, errore: 'Il Comando non ha trovato dati di Salute nelle ultime 2 ore.' }`.
  - Valori fuori range ignorati (null): fc fuori 25–250, kcal fuori 0–5000, peso fuori 25–350.
- [ ] **Step 2:** run `npx vitest run src/lib/watch.test.ts` → FAIL.
- [ ] **Step 3:** implementa `parseWatch`.
- [ ] **Step 4: test di importazione** (fake-indexeddb, come gli altri test lib)
  - Seduta completata alle 10:00, `fine` 10:32 → `watch` scritto su quella seduta, `importatoIl` = `ora`.
  - `fine` null → usa `ora` come riferimento.
  - Nessuna seduta entro 4h → `{ ok:false, scegli: [...] }` con le ultime 10 completate, più recente prima; con `opz.sedutaId` → scrive su quella.
  - Peso: aggiunge `Pesata` (data = `fine` o `ora`) solo se non esiste già una pesata nello stesso giorno locale con |kg − peso| < 0,05. Seconda importazione identica → `pesoAggiunto:false`, nessun duplicato, `watch` sovrascritto.
  - Testo non valido → nessuna scrittura nel DB.
- [ ] **Step 5:** implementa `trovaSeduta`, `importaWatch` (una transazione rw su `sedute` e `pesate`), `ESEMPIO_WATCH`.
- [ ] **Step 6: backup** – in `backup.test.ts`: round-trip di una seduta con `watch`; un backup con `watch: "x"` o `watch.fcMedia: "x"` → `Backup non valido: sedute`. Aggiorna il validatore `sedute` (campo assente ok; se presente: oggetto, numerici `number|null`, `fine`/`importatoIl` stringhe).
- [ ] **Step 7:** `npx vitest run` tutto verde; commit `feat(watch): parser e importazione dati Apple Watch`.

### Task 2: Interfaccia, guida e Progressi

**Files:**
- Create: `src/components/ImportaWatch.tsx`, `src/components/ImportaWatch.test.tsx`, `src/pages/GuidaWatch.tsx`
- Modify: `src/App.tsx` (rotta `/guida-watch`), `src/pages/Home.tsx`, `src/pages/Allenamento.tsx` (schermata `finito`), `src/pages/Impostazioni.tsx`, `src/pages/Progressi.tsx`, `docs/GUIDA.md`

**Interfaces – Consumes:** Task 1 (`importaWatch`, `parseWatch`, `ESEMPIO_WATCH`, `SedutaLog.watch`).

- [ ] **Step 1: test del componente** (`ImportaWatch.test.tsx`, mock di `navigator.clipboard.readText`)
  - Tocco su "Importa dati dal Watch" con appunti validi → messaggio di successo che mostra "Battito medio 128 bpm · max 171 · 357 kcal" (valori arrotondati all'intero) e, se aggiunto, "Peso aggiornato: 80,2 kg".
  - `readText` assente o che rifiuta → compare textarea "Incolla qui il testo del Comando" + bottone "Importa"; funziona con lo stesso testo.
  - Errore di parse → messaggio con `role="alert"` e copy del parser.
  - Esito `scegli` → elenco di sedute (data locale + nome seduta) come bottoni; tocco → importa su quella seduta.
- [ ] **Step 2:** implementa `ImportaWatch({ variante?: 'card' | 'compatto', onImportato?: () => void })`. La card ha titolo "Hai finito con il Watch?" e link "Come si configura" → `/guida-watch`.
- [ ] **Step 3: integrazione**
  - Home: mostra la card se esiste una seduta completata nelle ultime 12 ore senza `watch` (`useLiveQuery`). Test in `Home.test.tsx`: visibile entro 12h senza watch, nascosta con watch o dopo 12h.
  - Allenamento, schermata finale (`finito`): `ImportaWatch` variante compatta.
  - Impostazioni: sezione "Apple Watch" con link alla guida e "Prova importazione": mostra l'esito di `parseWatch(ESEMPIO_WATCH)` senza scrivere nel DB, così l'utente vede come appaiono i dati.
  - Progressi: nello storico sedute, se `watch` presente, riga "♥ media/max bpm · kcal"; nuovo grafico recharts "Battito medio per allenamento" (solo se ≥ 2 sedute con `fcMedia`). Nota sotto il grafico: "Valori calcolati dal Comando su una finestra di 2 ore: possono differire leggermente dall'app Fitness. Informativi, non medici."
- [ ] **Step 4: pagina `/guida-watch`** (e la stessa guida in fondo a `docs/GUIDA.md`, sezione "Apple Watch"). Passi numerati in italiano, con i nomi delle azioni di Comandi Rapidi e una nota "i nomi possono variare leggermente con la versione di iOS":
  1. App Comandi Rapidi → scheda Automazione → "+" → "Allenamento Apple Watch" → scegli "Termina" e "Qualsiasi allenamento" → "Esegui immediatamente" (su iOS meno recenti: disattiva "Chiedi prima di eseguire") → "Nuovo comando rapido vuoto".
  2. "Trova campioni di salute": Tipo = Frequenza cardiaca, Data di inizio "è nelle ultime" 2 ore.
  3. "Calcola statistiche" sui campioni: Media → rinomina la variabile "FC media". Ripeti per Massimo ("FC max"), Minimo ("FC min"), Conteggio ("Campioni"). Se chiede cosa usare, scegli la proprietà "Valore".
  4. "Trova campioni di salute": Energia attiva, ultime 2 ore → "Calcola statistiche" Somma → "Kcal".
  5. "Trova campioni di salute": Peso, ordina per Data di inizio "Dal più recente", Limite 1 → "Peso".
  6. Azione "Testo" esattamente così (con le variabili al posto dei nomi tra parentesi): `ALLENAMENTO-WATCH v1` / `fine=[Data attuale, formato ISO 8601]` / `fc_media=[FC media]` / `fc_max=[FC max]` / `fc_min=[FC min]` / `campioni=[Campioni]` / `kcal=[Kcal]` / `peso=[Peso]` (una per riga), con un blocco copiabile e un bottone "Copia modello".
  7. "Copia negli appunti".
  8. "Mostra notifica": "Dati pronti: apri l'app e tocca Importa".
  - Uso: dopo l'allenamento apri l'app → tocca "Importa dati dal Watch" → tocca "Incolla" nella bolla di iOS.
  - Limiti: se l'allenamento è stato avviato con Siri l'automazione può non partire → esegui il Comando a mano dalla app Comandi Rapidi; i valori su finestra di 2 ore possono differire da Fitness; dati solo sul telefono.
- [ ] **Step 5:** `npx vitest run` + `npm run build` verdi; commit `feat(watch): importazione con un tocco, guida e grafico battito`.

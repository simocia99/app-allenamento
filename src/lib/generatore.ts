import type { Attrezzo, Dotazione, Esercizio, Gruppo, Livello, Obiettivo, Pattern, Profilo, SkillId, Zona } from '../types'
import { SKILL, type Skill } from '../data/calisthenics'
import type { LivelliSkill } from './skill'
import type { SedutaLog, SerieLog } from './db'
import { prescrizioneSettimana } from './progressione'
import { perId } from '../data/esercizi'

// ---------------------------------------------------------------------------
// Tipi prodotti
// ---------------------------------------------------------------------------

export interface Prescrizione {
  esercizioId: string
  serie: number
  ripMin: number
  ripMax: number
  rir: number
  recuperoSec: number
  nota?: string
  /** Skill di calisthenics a cui appartiene la voce (blocco skill o potenziamento dedicato). */
  skill?: SkillId
  /** 'skill' = passo corrente della scala; 'propedeutica' e 'potenziamento' = lavoro di supporto alla skill. */
  ruolo?: 'skill' | 'propedeutica' | 'potenziamento'
}

export interface SedutaTpl {
  nome: string
  focus: Gruppo[]
  esercizi: Prescrizione[]
  cardio?: { tipo: string; minuti: number; intensita: string }
}

export interface Piano {
  id: string
  creatoIl: string
  profilo: Profilo
  split: string
  settimane: 5
  sedute: SedutaTpl[]
  spiegazioni: { testo: string; fonte: string }[]
  avvisi: string[]
  attivo: boolean
  /** Quando è cambiato il passo di ogni skill in questa scheda (avanzamento o passo indietro): lo storico conta da lì. */
  skillDal?: Partial<Record<SkillId, string>>
}

// ---------------------------------------------------------------------------
// Fonti
// ---------------------------------------------------------------------------

const F = {
  acsm: 'ACSM 2009 – Progression Models in Resistance Training',
  volume: 'Schoenfeld et al. 2017 – volume e ipertrofia',
  frequenza: 'Schoenfeld et al. 2016 – frequenza di allenamento',
  issn: 'ISSN 2017 – proteine ed esercizio',
  nsca: 'NSCA – Essentials of Strength Training and Conditioning',
  oms: 'OMS 2020 – Linee guida attività fisica',
  cali: 'S. Low 2016 – Overcoming Gravity; C. Sommer 2008 – Building the Gymnastic Body',
} as const

// ---------------------------------------------------------------------------
// Utilità: PRNG deterministico e hash
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashStringa(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function seedDaProfilo(p: Profilo): number {
  return hashStringa(JSON.stringify([
    p.sesso, p.eta, p.altezzaCm, p.pesoKg, p.obiettivo, p.esperienza, p.giorni, p.durataMin,
    [...(p.dotazione ?? [])].sort(), [...(p.infortuni ?? [])].sort(), p.attivita,
    // le skill entrano nel seed solo se presenti: i profili senza skill mantengono la stessa scheda di prima
    ...(p.skill?.length ? [[...p.skill].sort()] : []),
  ]))
}

/** Seed per "Rigenera": mescola l'orario al profilo così una rigenerazione a profilo invariato cambia la scheda. */
export function seedRigenera(p: Profilo, ora: number = Date.now()): number {
  return (seedDaProfilo(p) ^ hashStringa(String(ora))) >>> 0
}

function nuovoId(seed: number): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
  if (c?.randomUUID) return c.randomUUID()
  return `piano-${Date.now().toString(36)}-${seed.toString(36)}`
}

// ---------------------------------------------------------------------------
// Filtri di idoneità
// ---------------------------------------------------------------------------

const RANGO: Record<Livello, number> = { principiante: 0, intermedio: 1, avanzato: 2 }

const ATTREZZI_DOTAZIONE: Record<Dotazione, Attrezzo[] | 'tutti'> = {
  // la palestra tipica ha sbarra e parallele, non sempre anelli e paralleline (vanno indicati a parte)
  palestra: ['bilanciere', 'manubri', 'cavi', 'macchine', 'kettlebell', 'elastici', 'corpo_libero', 'palla_medica', 'fitball', 'foam_roller', 'bilanciere_ez', 'altro', 'sbarra', 'parallele'],
  manubri: ['manubri', 'corpo_libero'],
  corpo_libero: ['corpo_libero'],
  elastici: ['elastici'],
  kettlebell: ['kettlebell'],
  sbarra: ['sbarra'],
  parallele: ['parallele'],
  paralleline: ['paralleline'],
  anelli: ['anelli'],
}

function dotazioneEffettiva(p: Profilo): Dotazione[] {
  return p.dotazione && p.dotazione.length > 0 ? p.dotazione : ['corpo_libero']
}

export function attrezzoConsentito(a: Attrezzo, p: Profilo): boolean {
  return dotazioneEffettiva(p).some((d) => {
    const lista = ATTREZZI_DOTAZIONE[d]
    return lista === 'tutti' || (lista?.includes(a) ?? false)
  })
}

/** Attrezzo principale o una delle alternative (es. trazioni: sbarra o anelli) nella dotazione. */
const attrezziOk = (e: Esercizio, p: Profilo) => [e.attrezzo, ...(e.attrezziAlternativi ?? [])].some((a) => attrezzoConsentito(a, p))

/** Calisthenics con oggetti di casa (tavolo, porta, sedia, gradino): solo a corpo libero, non in palestra. */
const oggettoDiCasa = (e: Esercizio, p: Profilo) =>
  !!e.calisthenics && e.attrezzo === 'altro' && dotazioneEffettiva(p).includes('corpo_libero') && !dotazioneEffettiva(p).includes('palestra')

const conPartner = (e: Esercizio) => /partner/i.test(e.nomeEn) || /partner/i.test(e.nome)
const zonaInfortunata = (e: Esercizio, p: Profilo) => e.zone.some((z) => (p.infortuni ?? []).includes(z))
const livelloOk = (e: Esercizio, p: Profilo) => RANGO[e.livello] <= RANGO[p.esperienza]

/** Esercizio multiarticolare "vero" (esclusi core, isolamenti, mobilità). */
export function isComposto(e: Esercizio): boolean {
  return e.multiarticolare && !['isolamento', 'core', 'mobilita', 'cardio'].includes(e.pattern)
}

export function idoneoPrincipale(e: Esercizio, p: Profilo): boolean {
  if (e.gruppo === 'mobilita' || e.gruppo === 'cardio') return false
  if (e.categoria === 'stretching' || e.categoria === 'cardio') return false
  // skill e propedeutiche di calisthenics entrano solo nel blocco skill, non nella scheda generica
  if (e.categoria === 'skill') return false
  // oggetti di casa (tavolo, porta, sedia, gradino): solo a corpo libero senza palestra, anche se la palestra elenca "altro"
  if (e.calisthenics && e.attrezzo === 'altro' && !oggettoDiCasa(e, p)) return false
  if (!(attrezziOk(e, p) || oggettoDiCasa(e, p)) || !livelloOk(e, p) || zonaInfortunata(e, p) || conPartner(e)) return false
  // prudenza: le varianti "dietro la nuca" stressano la spalla in extrarotazione e non offrono vantaggi
  if (/behind the neck|behind neck/i.test(e.nomeEn) || /dietro (la )?nuca/i.test(e.nome)) return false
  const palestra = dotazioneEffettiva(p).includes('palestra')
  if (e.categoria === 'strongman' && !(palestra && p.esperienza === 'avanzato')) return false
  if (e.pattern === 'olimpico' && !(palestra && RANGO[p.esperienza] >= 1)) return false
  if ((e.categoria === 'plyometrics' || e.pattern === 'pliometria') && p.esperienza === 'principiante') return false
  return true
}

function idoneoMobilita(e: Esercizio, p: Profilo): boolean {
  if (e.gruppo !== 'mobilita' || e.categoria !== 'stretching') return false
  if (zonaInfortunata(e, p) || !livelloOk(e, p) || conPartner(e)) return false
  if (/jump|frog|split squat/i.test(e.nomeEn)) return false
  return e.attrezzo === 'corpo_libero' || e.attrezzo === 'altro' || attrezzoConsentito(e.attrezzo, p)
}

// ---------------------------------------------------------------------------
// Preferenze di selezione (esercizi "classici" del personal trainer)
// ---------------------------------------------------------------------------

const CLASSICI = new Set([
  // petto
  'Barbell Bench Press - Medium Grip', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Barbell Incline Bench Press - Medium Grip',
  'Machine Bench Press', 'Dumbbell Flyes', 'Cable Crossover', 'Butterfly', 'Pushups', 'Incline Push-Up', 'Push-Ups With Feet Elevated',
  'Floor Press with Kettlebell', 'Bands Bench Press',
  // dorso
  'Wide-Grip Lat Pulldown', 'Close-Grip Front Lat Pulldown', 'Seated Cable Rows', 'One-Arm Dumbbell Row', 'Bent Over Barbell Row',
  'Pullups', 'Chin-Up', 'T-Bar Row with Handle', 'Bent Over Two-Dumbbell Row', 'Straight-Arm Pulldown', 'Leverage Iso Row', 'Inverted Row',
  'One-Arm Kettlebell Row', 'Two-Arm Kettlebell Row',
  // spalle
  'Seated Dumbbell Press', 'Standing Military Press', 'Machine Shoulder (Military) Press', 'Dumbbell Shoulder Press', 'Side Lateral Raise',
  'Cable Seated Lateral Raise', 'Reverse Flyes', 'Face Pull', 'Reverse Machine Flyes', 'Seated Barbell Military Press',
  'One-Arm Side Laterals', 'Two-Arm Kettlebell Military Press', 'Shoulder Press - With Bands', 'Lateral Raise - With Bands',
  // quadricipiti
  'Barbell Squat', 'Barbell Full Squat', 'Leg Press', 'Hack Squat', 'Front Barbell Squat', 'Goblet Squat', 'Dumbbell Lunges',
  'Split Squat with Dumbbells', 'Barbell Walking Lunge', 'Leg Extensions', 'Dumbbell Squat', 'Bodyweight Squat', 'Dumbbell Step Ups',
  // femorali / glutei
  'Romanian Deadlift', 'Stiff-Legged Dumbbell Deadlift', 'Stiff-Legged Barbell Deadlift', 'Lying Leg Curls', 'Seated Leg Curl',
  'Good Morning', 'Glute Ham Raise', 'Natural Glute Ham Raise', 'Barbell Hip Thrust', 'Barbell Glute Bridge', 'Pull Through',
  'Butt Lift (Bridge)', 'Single Leg Glute Bridge', 'One-Legged Cable Kickback', 'Kettlebell One-Legged Deadlift',
  // braccia, polpacci
  'Barbell Curl', 'Dumbbell Bicep Curl', 'Hammer Curls', 'Incline Dumbbell Curl', 'EZ-Bar Curl', 'Preacher Curl', 'Standing Biceps Cable Curl',
  'Dumbbell Alternate Bicep Curl', 'Triceps Pushdown', 'Triceps Pushdown - Rope Attachment', 'EZ-Bar Skullcrusher',
  'Cable Rope Overhead Triceps Extension', 'Close-Grip Barbell Bench Press', 'Dips - Triceps Version', 'Bench Dips',
  'Standing Dumbbell Triceps Extension', 'Standing Calf Raises', 'Seated Calf Raise', 'Calf Press On The Leg Press Machine',
  'Smith Machine Calf Raise', 'Standing Dumbbell Calf Raise',
  // core
  'Barbell Deadlift',
  'Plank', 'Dead Bug', 'Cable Crunch', 'Pallof Press', 'Reverse Crunch', 'Side Bridge', 'Ab Roller', 'Hanging Leg Raise', 'Crunches',
])

/** Varianti poco utili o ridondanti: scelte solo se non c'è altro. */
const SCONSIGLIATI = new Set(['Kneeling Squat', 'Jefferson Squats', 'Squat with Plate Movers'])
/** Stacchi da terra classici (gruppo 'lombari' nei dati) ammessi nello slot hinge dei femorali per l'obiettivo forza. */
const STACCHI_FORZA = /^(barbell deadlift|sumo deadlift|deadlift with bands|trap bar deadlift)$/i
const ARTI_INFERIORI = new Set<Gruppo>(['quadricipiti', 'femorali', 'glutei', 'polpacci'])
const PATTERN_PRINCIPALI = new Set<Pattern>(['squat', 'hinge', 'spinta_orizzontale', 'spinta_verticale', 'tirata_orizzontale', 'tirata_verticale'])
const PUSH_PULL_CORE = new Set<Pattern>(['spinta_orizzontale', 'spinta_verticale', 'tirata_orizzontale', 'tirata_verticale', 'core'])
/** Esercizi a peso corporeo (pavimento o attrezzi da calisthenics). */
const PESO_CORPOREO = new Set<Attrezzo>(['corpo_libero', 'sbarra', 'parallele', 'paralleline', 'anelli'])
const PESI_LIBERI = new Set<Attrezzo>(['bilanciere', 'manubri', 'kettlebell', 'corpo_libero', 'bilanciere_ez'])
/** Attrezzi con sovraccarico misurabile: solo questi possono essere l'esercizio "principale" a 3–6 ripetizioni in forza. */
const CARICO_ESTERNO = new Set<Attrezzo>(['bilanciere', 'manubri', 'kettlebell', 'bilanciere_ez'])
const rangoAttrezzo = (a: Attrezzo) => (a === 'bilanciere' ? 0 : PESI_LIBERI.has(a) ? 1 : 2)

const PUNTEGGIO_ATTREZZO: Partial<Record<Attrezzo, number>> = {
  bilanciere: 2, manubri: 2, cavi: 2, macchine: 2, corpo_libero: 2, bilanciere_ez: 1.5, sbarra: 2, parallele: 2, paralleline: 2, anelli: 2,
  kettlebell: 1, elastici: 1, altro: 0, palla_medica: -1, fitball: -1, foam_roller: -2,
}

// ---------------------------------------------------------------------------
// Split, volume, slot
// ---------------------------------------------------------------------------

const MAGGIORI: Gruppo[] = ['petto', 'dorso', 'spalle', 'quadricipiti', 'femorali', 'glutei']
const MINORI: Gruppo[] = ['bicipiti', 'tricipiti', 'polpacci', 'addome']

const RANGE_VOLUME: Record<Livello, [number, number]> = { principiante: [8, 10], intermedio: [10, 16], avanzato: [14, 20] }
/** Forza: meno serie, più pesanti e con recuperi lunghi (ACSM 2009). */
const RANGE_VOLUME_FORZA: Record<Livello, [number, number]> = { principiante: [6, 8], intermedio: [8, 12], avanzato: [10, 14] }

export function rangeVolume(obiettivo: Obiettivo, esperienza: Livello): [number, number] {
  return (obiettivo === 'forza' ? RANGE_VOLUME_FORZA : RANGE_VOLUME)[esperienza]
}
const VOLUME_MINORI: Record<Livello, number> = { principiante: 4, intermedio: 6, avanzato: 8 }

const FB: Gruppo[] = ['quadricipiti', 'petto', 'dorso', 'femorali', 'spalle', 'glutei', 'tricipiti', 'bicipiti', 'polpacci', 'addome']
const UPPER: Gruppo[] = ['petto', 'dorso', 'spalle', 'tricipiti', 'bicipiti']
const LOWER: Gruppo[] = ['quadricipiti', 'femorali', 'glutei', 'polpacci', 'addome']
const PUSH: Gruppo[] = ['petto', 'spalle', 'tricipiti']
const PULL: Gruppo[] = ['dorso', 'bicipiti', 'addome']
const LEGS: Gruppo[] = ['quadricipiti', 'femorali', 'glutei', 'polpacci', 'addome']

function sceltaSplit(giorni: number): { split: string; sedute: { nome: string; focus: Gruppo[] }[] } {
  switch (giorni) {
    case 2: return { split: 'Full body ×2', sedute: [{ nome: 'Full body A', focus: FB }, { nome: 'Full body B', focus: FB }] }
    case 3: return { split: 'Full body ×3', sedute: [{ nome: 'Full body A', focus: FB }, { nome: 'Full body B', focus: FB }, { nome: 'Full body C', focus: FB }] }
    case 4: return { split: 'Upper/Lower ×2', sedute: [{ nome: 'Upper A', focus: UPPER }, { nome: 'Lower A', focus: LOWER }, { nome: 'Upper B', focus: UPPER }, { nome: 'Lower B', focus: LOWER }] }
    case 5: return { split: 'Upper/Lower + Push/Pull/Legs', sedute: [{ nome: 'Upper', focus: UPPER }, { nome: 'Lower', focus: LOWER }, { nome: 'Push', focus: PUSH }, { nome: 'Pull', focus: PULL }, { nome: 'Legs', focus: LEGS }] }
    default: return { split: 'Push/Pull/Legs ×2', sedute: [{ nome: 'Push A', focus: PUSH }, { nome: 'Pull A', focus: PULL }, { nome: 'Legs A', focus: LEGS }, { nome: 'Push B', focus: PUSH }, { nome: 'Pull B', focus: PULL }, { nome: 'Legs B', focus: LEGS }] }
  }
}

interface Slot { pattern: Pattern[]; composto?: boolean }
const SLOT: Partial<Record<Gruppo, Slot[]>> = {
  petto: [{ pattern: ['spinta_orizzontale'], composto: true }, { pattern: ['spinta_orizzontale'], composto: true }, { pattern: ['isolamento', 'spinta_orizzontale'], composto: false }],
  dorso: [{ pattern: ['tirata_verticale'], composto: true }, { pattern: ['tirata_orizzontale'], composto: true }, { pattern: ['tirata_verticale', 'tirata_orizzontale', 'isolamento'] }],
  spalle: [{ pattern: ['spinta_verticale'], composto: true }, { pattern: ['isolamento'], composto: false }, { pattern: ['isolamento', 'tirata_orizzontale', 'spinta_orizzontale'] }],
  quadricipiti: [{ pattern: ['squat'], composto: true }, { pattern: ['affondo'], composto: true }, { pattern: ['isolamento'] }],
  femorali: [{ pattern: ['hinge'], composto: true }, { pattern: ['isolamento'] }],
  glutei: [{ pattern: ['hinge'] }, { pattern: ['affondo', 'isolamento'] }],
  bicipiti: [{ pattern: ['isolamento'] }],
  tricipiti: [{ pattern: ['isolamento'] }, { pattern: ['spinta_orizzontale'], composto: true }],
  polpacci: [{ pattern: ['isolamento'] }],
  addome: [{ pattern: ['core'] }],
}
/** Gruppi in cui la seconda occorrenza settimanale inverte i primi due slot (varietà di pattern). */
const ALTERNA = new Set<Gruppo>(['dorso', 'femorali'])

const MUSCOLI_GRUPPO: Partial<Record<Gruppo, string[]>> = {
  petto: ['chest'], dorso: ['lats', 'middle back', 'traps'], spalle: ['shoulders'], quadricipiti: ['quadriceps'],
  femorali: ['hamstrings'], glutei: ['glutes', 'abductors', 'adductors'], bicipiti: ['biceps', 'forearms'],
  tricipiti: ['triceps'], polpacci: ['calves'], addome: ['abdominals', 'lower back'],
}

// ---------------------------------------------------------------------------
// Prescrizione per obiettivo (ACSM 2009, NSCA, spec §7)
// ---------------------------------------------------------------------------

type Tipo = 'potenza' | 'composto' | 'isolamento' | 'core' | 'mobilita'

function tipoEsercizio(e: Esercizio): Tipo {
  if (e.gruppo === 'mobilita' || e.pattern === 'mobilita') return 'mobilita'
  if (e.pattern === 'core') return 'core'
  if (e.pattern === 'pliometria' || e.pattern === 'olimpico') return 'potenza'
  return isComposto(e) ? 'composto' : 'isolamento'
}

const ORDINE_TIPO: Record<Tipo, number> = { potenza: 0, composto: 1, isolamento: 2, core: 3, mobilita: 4 }
const isometrico = (e: Esercizio) => /plank|side bridge|hold|isometric|vacuum|wipers/i.test(e.nomeEn)

/**
 * @param primoComposto primo multiarticolare della seduta (recupero più lungo)
 * @param principale primo esercizio con carico esterno (non corpo libero) del suo pattern fondamentale nella seduta (in forza: 3–6 ripetizioni)
 */
function prescrivi(e: Esercizio, p: Profilo, primoComposto: boolean, principale: boolean): Omit<Prescrizione, 'esercizioId' | 'serie'> {
  const ob: Obiettivo = p.obiettivo
  const liv = p.esperienza
  const dim = ob === 'dimagrimento'
  const note: string[] = []
  const tipo = tipoEsercizio(e)
  let r: { ripMin: number; ripMax: number; rir: number; recuperoSec: number }

  switch (tipo) {
    case 'mobilita':
      return { ripMin: 30, ripMax: 45, rir: 3, recuperoSec: 30, nota: 'Mobilità: mantieni 30–45 secondi per lato (i valori sono secondi), respirando e senza dolore.' }
    case 'core':
      if (isometrico(e)) {
        r = { ripMin: 20, ripMax: 40, rir: 2, recuperoSec: dim ? 45 : 60 }
        note.push('Tenuta isometrica: i valori sono secondi.')
      } else r = { ripMin: 10, ripMax: 15, rir: 2, recuperoSec: dim ? 45 : 60 }
      break
    case 'potenza':
      if (ob === 'forza') r = { ripMin: 3, ripMax: 5, rir: 3, recuperoSec: 180 }
      else if (e.pattern === 'olimpico') r = { ripMin: 3, ripMax: 5, rir: 3, recuperoSec: 120 }
      else r = { ripMin: 5, ripMax: 8, rir: 3, recuperoSec: dim ? 60 : 90 }
      note.push('Esplosivo: massima qualità e atterraggi morbidi; fermati quando la velocità cala.')
      break
    case 'composto':
      if (ob === 'forza' && principale) r = { ripMin: 3, ripMax: liv === 'avanzato' ? 5 : 6, rir: liv === 'avanzato' ? 1 : 2, recuperoSec: primoComposto ? 240 : 180 }
      else if (ob === 'forza') r = { ripMin: 6, ripMax: 10, rir: 2, recuperoSec: 150 }
      else r = { ripMin: 6, ripMax: 10, rir: liv === 'principiante' ? 3 : 2, recuperoSec: dim ? (primoComposto ? 120 : 90) : (primoComposto ? 180 : 120) }
      if (PESO_CORPOREO.has(e.attrezzo)) note.push('A corpo libero: scegli la variante (più facile o più difficile) che ti porta vicino al cedimento tecnico nel range indicato.')
      // trazioni alla sbarra: chi non è avanzato spesso non arriva al range, serve una via d'accesso
      if (e.attrezzo === 'sbarra' && e.pattern === 'tirata_verticale' && liv !== 'avanzato' && !/scapular/i.test(e.nomeEn)) note.push('Se non riesci ancora, usa un elastico di assistenza o esegui solo la discesa lenta (negative).')
      break
    default: // isolamento
      if (ob === 'forza') r = { ripMin: 8, ripMax: 12, rir: 2, recuperoSec: 90 }
      else r = { ripMin: 10, ripMax: 15, rir: liv === 'principiante' ? 2 : 1, recuperoSec: dim ? 60 : 75 }
      if (dim) note.push('Opzionale: in superserie con l\'esercizio successivo per risparmiare tempo.')
  }
  // squat a corpo libero: il carico è basso, servono ripetizioni alte per uno stimolo utile
  if (/^bodyweight squat$|air squat/i.test(e.nomeEn)) r = { ...r, ripMin: 15, ripMax: 25 }
  // nordic e glute-ham raise: eccentrico molto intenso, poche ripetizioni (Bourne 2017; Al Attar 2017)
  if (/nordic|glute.?ham/i.test(e.nomeEn)) r = { ...r, ripMin: 3, ripMax: 6, rir: Math.max(r.rir, 2), recuperoSec: Math.max(r.recuperoSec, 120) }
  // forza a corpo libero su sbarra, parallele o anelli: oltre il range si aggiunge peso
  if (ob === 'forza' && tipo === 'composto' && ['sbarra', 'parallele', 'anelli'].includes(e.attrezzo) && !/scapular/i.test(e.nomeEn)) {
    note.push('Quando superi il range a corpo libero aggiungi zavorra (zaino o cintura con dischi).')
  }
  // Good morning: carico sulla zona lombare in leva lunga, mai sotto le 8 ripetizioni
  if (/good ?morning/i.test(e.nomeEn) && r.ripMin < 8) r = { ...r, ripMin: 8, ripMax: Math.max(r.ripMax, 12), recuperoSec: Math.min(r.recuperoSec, 150) }
  return { ...r, ...(note.length ? { nota: note.join(' ') } : {}) }
}

/** Recupero stimato per gruppo, usato per stimare la durata prima della selezione. */
function recuperoStimato(g: Gruppo, ob: Obiettivo): number {
  if (g === 'addome') return 60
  const maggiore = MAGGIORI.includes(g)
  if (ob === 'forza') return maggiore ? 180 : 90
  if (ob === 'dimagrimento') return maggiore ? 90 : 60
  return maggiore ? 120 : 75
}

// ---------------------------------------------------------------------------
// Cardio (dimagrimento) – elenco curato
// ---------------------------------------------------------------------------

const ZONA2 = 'Moderata (zona 2): respiro accelerato ma riesci a parlare'
const CARDIO: { tipo: string; palestra: boolean; evita: Zona[]; intensita: string }[] = [
  { tipo: 'Camminata in salita su tapis roulant', palestra: true, evita: [], intensita: ZONA2 },
  { tipo: 'Cyclette', palestra: true, evita: [], intensita: ZONA2 },
  { tipo: 'Vogatore', palestra: true, evita: ['schiena_bassa'], intensita: ZONA2 },
  { tipo: 'Ellittica', palestra: true, evita: [], intensita: ZONA2 },
  { tipo: 'Corsa leggera', palestra: false, evita: ['ginocchio', 'caviglia'], intensita: 'Leggera: ritmo da conversazione' },
  { tipo: 'Corda', palestra: false, evita: ['ginocchio', 'caviglia'], intensita: 'Blocchi da 1 minuto con 30 secondi di pausa' },
  { tipo: 'HIIT a corpo libero', palestra: false, evita: ['ginocchio', 'caviglia'], intensita: 'Intervalli: 30 secondi intensi e 60 secondi di recupero' },
  { tipo: 'Camminata veloce all\'aperto (in salita se possibile)', palestra: false, evita: [], intensita: ZONA2 },
]

// ---------------------------------------------------------------------------
// Calisthenics: blocco skill (passo corrente, propedeutiche, potenziamento)
// ---------------------------------------------------------------------------

const ETICHETTA_ATTREZZO: Partial<Record<Attrezzo, string>> = { sbarra: 'una sbarra', anelli: 'gli anelli', parallele: 'le parallele', paralleline: 'le paralleline' }
const ETICHETTA_ZONA: Record<Zona, string> = { spalla: 'alla spalla', gomito: 'al gomito', polso: 'al polso', schiena_bassa: 'alla schiena bassa', anca: 'all’anca', ginocchio: 'al ginocchio', caviglia: 'alla caviglia', collo: 'al collo' }

/** Gruppo "àncora": il blocco skill va nelle sedute che lo allenano (le leve con le tirate, planche e verticale con le spinte…). */
const ANCORA_SKILL: Record<SkillId, Gruppo> = {
  front_lever: 'dorso', back_lever: 'dorso', muscle_up: 'dorso', bandiera: 'dorso',
  planche: 'spalle', verticale: 'spalle', l_sit: 'addome', pistol_squat: 'quadricipiti',
}

/** Per le skill il pavimento e "altro" (box, muro, rialzo) ci sono sempre; il resto segue la dotazione. */
export const attrezzoSkillOk = (a: Attrezzo, p: Profilo): boolean => a === 'corpo_libero' || a === 'altro' || attrezzoConsentito(a, p)

/** Esercizio del blocco skill: attrezzo (o alternativa) disponibile e nessuna zona infortunata. Nessun filtro sull'esperienza: chi sceglie una skill deve poter arrivare ai passi avanzati. */
export const eseguibileSkill = (e: Esercizio, p: Profilo): boolean =>
  [e.attrezzo, ...(e.attrezziAlternativi ?? [])].some((a) => attrezzoSkillOk(a, p)) && !zonaInfortunata(e, p)

/** Perché la skill non si può allenare con questo profilo (attrezzi o zone), oppure undefined. */
export function motivoSkillEsclusa(skill: Skill, p: Profilo): string | undefined {
  if (skill.attrezzi.length > 0 && !skill.attrezzi.some((g) => g.every((a) => attrezzoSkillOk(a, p)))) {
    return `Serve ${skill.attrezzi.map((g) => g.map((a) => ETICHETTA_ATTREZZO[a] ?? a).join(' e ')).join(' o ')}`
  }
  const zona = skill.zone.find((z) => (p.infortuni ?? []).includes(z))
  return zona ? `Sconsigliata con problemi ${ETICHETTA_ZONA[zona]}` : undefined
}

/** Livello salvato → indice valido: assente o malformato = -1 (propedeutiche), oltre la scala = ultimo passo. */
export function normalizzaPasso(skill: Skill, n: unknown): number {
  return typeof n === 'number' && Number.isInteger(n) ? Math.min(Math.max(n, -1), skill.passi.length - 1) : -1
}

/** Motivo per cui il passo non si allena; `zona` = colpa di una zona d'infortunio (serve il via libera sanitario). */
export interface MotivoPasso { testo: string; zona: boolean }

/** Perché il passo (o le propedeutiche al livello -1) non si può allenare con questo profilo, oppure undefined. */
export function motivoPassoDettaglio(skill: Skill, passo: number, p: Profilo): MotivoPasso | undefined {
  if (passo < 0) {
    const prop = skill.propedeutiche.map((id) => perId.get(id)).filter((e): e is Esercizio => !!e)
    if (prop.some((e) => eseguibileSkill(e, p))) return undefined
    // zona solo se almeno una propedeutica avrebbe gli attrezzi ma è bloccata da un infortunio
    const zona = prop.some((e) => zonaInfortunata(e, p) && [e.attrezzo, ...(e.attrezziAlternativi ?? [])].some((a) => attrezzoSkillOk(a, p)))
    return { testo: 'nessuna propedeutica è eseguibile con la tua dotazione e le zone indicate', zona }
  }
  const e = perId.get(skill.passi[passo].esercizioId)
  if (!e) return { testo: 'il passo attuale non è nel catalogo', zona: false }
  if (zonaInfortunata(e, p)) return { testo: `il passo attuale (${e.nome}) carica una zona che hai indicato`, zona: true }
  if (!eseguibileSkill(e, p)) return { testo: `il passo attuale (${e.nome}) richiede attrezzi che non hai`, zona: false }
  return undefined
}

export const motivoPasso = (skill: Skill, passo: number, p: Profilo): string | undefined => motivoPassoDettaglio(skill, passo, p)?.testo

/**
 * Prescrizione dopo una sostituzione manuale (Scheda). Fuori dal blocco skill resta la stessa.
 * Nel blocco skill restano skill, ruolo e nota solo se il sostituto è nelle liste della skill (passi, propedeutiche,
 * potenziamento) ed è dello stesso tipo (tenuta o ripetizioni); altrimenti diventa una voce normale con la sua
 * prescrizione, così i secondi di una tenuta non vengono letti come ripetizioni.
 */
export function prescrizioneSostituto(pr: Prescrizione, nuovo: Esercizio, p: Profilo): Prescrizione {
  if (!pr.skill) return { ...pr, esercizioId: nuovo.id }
  const s = SKILL[pr.skill]
  const vecchio = perId.get(pr.esercizioId)
  const inLista = !!s && [...s.passi.map((x) => x.esercizioId), ...s.propedeutiche, ...s.potenziamento].includes(nuovo.id)
  const tenuta = (e: Esercizio) => e.isometrico ?? isometrico(e)
  if (inLista && !!vecchio && tenuta(vecchio) === tenuta(nuovo)) return { ...pr, esercizioId: nuovo.id }
  return { esercizioId: nuovo.id, serie: pr.serie, ...prescrivi(nuovo, p, false, false) }
}

const NOTA_QUALITA = 'Qualità prima di tutto: fermati quando la forma cede.'
/** Skill a una gamba: obiettivi e registrazioni per gamba. */
const SKILL_PER_GAMBA = new Set<SkillId>(['pistol_squat'])
const COPY_AVANZAMENTO = (max: number, iso: boolean) =>
  `Quando arrivi a ${max}${iso ? ' s' : ' ripetizioni'} in ogni serie per due sedute di fila ti propongo il passo successivo.`
const RISC_SKILL = 'Prima: 5–10 minuti di riscaldamento generale, con polsi e spalle.'

/** Prescrizione del passo corrente: 3–4 serie all'obiettivo del passo, recuperi lunghi (lavoro di qualità neuromuscolare). */
export function prescrizionePasso(skill: Skill, passo: number, breve = false): Prescrizione {
  const ps = skill.passi[passo]
  const iso = ps.obiettivo.tipo === 'secondi'
  return {
    esercizioId: ps.esercizioId, serie: breve ? 3 : 4, ripMin: ps.obiettivo.min, ripMax: ps.obiettivo.max, rir: 2, recuperoSec: 150,
    nota: `${iso ? 'Tenuta: i valori sono secondi; chiudi ogni serie 2–3 s prima del tuo massimo. ' : ''}${SKILL_PER_GAMBA.has(skill.id) ? 'I valori sono per gamba. ' : ''}${NOTA_QUALITA} ${COPY_AVANZAMENTO(ps.obiettivo.max, iso)}`,
    skill: skill.id, ruolo: 'skill',
  }
}

function prescrizioneSupporto(e: Esercizio, p: Profilo, skill: Skill, ruolo: 'propedeutica' | 'potenziamento', serie: number, forzaBase = false): Prescrizione {
  let base: Omit<Prescrizione, 'esercizioId' | 'serie'>
  // base di forza al livello -1: tenute brevi e pulite (es. pike hold 3 × 10–20 s)
  if (e.isometrico && forzaBase) base = { ripMin: 10, ripMax: 20, rir: 2, recuperoSec: 90, nota: 'Tenuta: i valori sono secondi; chiudi 2–3 s prima del tuo massimo.' }
  else if (e.isometrico) base = { ripMin: 20, ripMax: 30, rir: 2, recuperoSec: 60, nota: 'Tenuta: i valori sono secondi.' }
  else {
    const b = prescrivi(e, p, false, false)
    base = { ...b, rir: Math.max(2, b.rir), recuperoSec: Math.min(b.recuperoSec, 120) }
  }
  const etichetta = `${ruolo === 'propedeutica' ? 'Propedeutica' : 'Potenziamento'} per ${skill.nome}.`
  return { esercizioId: e.id, serie, ...base, nota: base.nota ? `${etichetta} ${base.nota}` : etichetta, skill: skill.id, ruolo }
}

/** Sceglie `quanti` esercizi eseguibili dalla lista, a rotazione tra le sedute; prima quelli adatti all'esperienza. */
function scegliSupporto(ids: string[], quanti: number, indice: number, p: Profilo, esclusi: Set<string>): Esercizio[] {
  if (quanti <= 0) return []
  const cand = ids.map((id) => perId.get(id)).filter((e): e is Esercizio => !!e && !esclusi.has(e.id) && eseguibileSkill(e, p))
  const adatti = cand.filter((e) => livelloOk(e, p))
  const lista = adatti.length >= quanti ? adatti : cand
  if (lista.length === 0) return []
  const k = indice % lista.length
  return [...lista.slice(k), ...lista.slice(0, k)].slice(0, quanti)
}

/** Attivazione (scapole, polsi, corpo cavo, mobilità): va prima del passo e non conta come lavoro di forza. */
const ATTIVAZIONE = new Set(['Scapular_Pull-Up', 'cali_active_hang', 'cali_hollow_body', 'cali_condizionamento_polsi', 'cali_dead_hang'])
export const diAttivazione = (e: Esercizio): boolean => ATTIVAZIONE.has(e.id) || e.categoria === 'stretching' || e.gruppo === 'mobilita'

/** Livello -1: un esercizio di forza specifico della skill, oltre alla mobilità (revisione PT, T6). */
const FORZA_BASE: Record<SkillId, string[]> = {
  planche: ['cali_planche_lean'],
  front_lever: ['cali_front_lever_raise', 'cali_tuck_front_lever'],
  back_lever: ['cali_arch_hold', 'cali_german_hang'],
  verticale: ['cali_pike_hold', 'cali_verticale_muro'],
  l_sit: ['cali_support_hold', 'cali_tuck_sit'],
  muscle_up: ['Pullups', 'Chin-Up'],
  bandiera: ['Side_Bridge'],
  pistol_squat: ['Single-Leg_High_Box_Squat'],
}

export interface OpzioniBlocco {
  /** Pratica breve (verticale nelle sedute in più): solo il passo, 2 serie. */
  pratica?: boolean
  /** Due skill nella stessa seduta: solo il passo a 3 serie (o una propedeutica al livello -1), niente potenziamento. */
  breve?: boolean
  /** Occorrenza della skill nella settimana: fa ruotare propedeutiche e potenziamento. */
  indice?: number
  /** Esercizi già presenti nella seduta. */
  esclusi?: Set<string>
}

/**
 * Blocco skill per una seduta, in quest'ordine (revisione PT, T8):
 * attivazione (scapole, polsi, corpo cavo) → passo corrente (3–4 serie) → propedeutiche di forza → potenziamento.
 * Livello -1 (non tiene il primo passo): un esercizio di forza specifico della skill al posto del passo, più una propedeutica.
 * Applica la settimana del mesociclo (5 = scarico: metà delle serie). Vuoto se la skill o il passo non sono eseguibili.
 */
export function bloccoSkill(skill: Skill, passo: number, p: Profilo, settimana: number, opz: OpzioniBlocco = {}): Prescrizione[] {
  const n = normalizzaPasso(skill, passo)
  if (motivoSkillEsclusa(skill, p) || motivoPasso(skill, n, p)) return []
  const breve = opz.breve ?? false
  const indice = opz.indice ?? 0
  const esclusi = new Set(opz.esclusi ?? [])
  const attivazione: Prescrizione[] = []
  const centro: Prescrizione[] = []
  const forza: Prescrizione[] = []
  if (n >= 0) {
    centro.push(prescrizionePasso(skill, n, breve))
    esclusi.add(skill.passi[n].esercizioId)
  } else {
    const base = FORZA_BASE[skill.id].map((id) => perId.get(id)).find((e): e is Esercizio => !!e && !esclusi.has(e.id) && eseguibileSkill(e, p))
    if (base) {
      centro.push(prescrizioneSupporto(base, p, skill, 'propedeutica', opz.pratica ? 2 : 3, true))
      esclusi.add(base.id)
    }
  }
  if (opz.pratica) {
    const pr = centro.map((x) => (x.ruolo === 'skill' ? { ...x, serie: 2, nota: `Pratica breve: 2 serie pulite. ${x.nota ?? ''}`.trim() } : x))
    return pr.map((x) => prescrizioneSettimana(x, settimana))
  }
  const nProp = breve ? (centro.length ? 0 : 1) : 1
  for (const e of scegliSupporto(skill.propedeutiche, nProp, indice, p, esclusi)) {
    const pr = prescrizioneSupporto(e, p, skill, 'propedeutica', n < 0 ? 3 : 2)
    ;(diAttivazione(e) ? attivazione : forza).push(pr)
    esclusi.add(e.id)
  }
  const potenziamento = breve ? [] : scegliSupporto(skill.potenziamento, 1, indice, p, esclusi).map((e) => prescrizioneSupporto(e, p, skill, 'potenziamento', 3))
  return [...attivazione, ...centro, ...forza, ...potenziamento].map((pr) => prescrizioneSettimana(pr, settimana))
}

/**
 * Avanzamento (scala di skill): si guarda il passo nelle ultime 2 sedute (non di scarico) in cui compare, `sedute`
 * dalla più vecchia alla più recente (la seduta appena finita in fondo).
 * - 'avanza': in entrambe, ogni serie prescritta (`serieRichieste`) ha raggiunto il massimo dell'obiettivo;
 *   con le skill a una gamba si registra per gamba: contano tutte le serie registrate.
 * - 'regredisci': in entrambe anche la serie migliore è sotto il minimo del passo (solo proposta, mai automatica).
 * Mai in settimana 5, mai oltre l'ultimo passo, nulla al livello -1 (si rifà il test nel profilo).
 */
export function valutaAvanzamento(skill: Skill, passo: number, sedute: SerieLog[][], serieRichieste: number, settimana?: number): 'avanza' | 'resta' | 'regredisci' {
  if (settimana === 5 || !Number.isInteger(passo) || passo < 0 || passo >= skill.passi.length) return 'resta'
  const ps = skill.passi[passo]
  const ultime = sedute
    .map((serie) => serie.filter((x) => x.esercizioId === ps.esercizioId && Number.isFinite(x.rip)))
    .filter((serie) => serie.length > 0)
    .slice(-2)
  if (ultime.length < 2) return 'resta'
  const richieste = Math.max(1, serieRichieste)
  if (passo < skill.passi.length - 1 && ultime.every((serie) => serie.length >= richieste && serie.every((x) => x.rip >= ps.obiettivo.max))) return 'avanza'
  if (passo > 0 && ultime.every((serie) => Math.max(...serie.map((x) => x.rip)) < ps.obiettivo.min)) return 'regredisci'
  return 'resta'
}

/**
 * Storico di un passo per `valutaAvanzamento`: le serie delle sedute completate (non di scarico), in ordine di data,
 * la cui scheda aveva quell'esercizio come passo ('skill') di quella skill; dopo un cambio di passo nella stessa scheda
 * (`skillDal`) contano solo le sedute successive. Così le registrazioni della base di forza del livello -1 o di prima
 * di un passo indietro non fanno avanzare dopo una sola seduta.
 */
export function storicoPasso(log: SedutaLog[], piani: Piano[], skill: SkillId, esercizioId: string): SerieLog[][] {
  const perIdPiano = new Map(piani.map((p) => [p.id, p]))
  return log
    .filter((l) => {
      if (!l.completata || l.settimana === 5) return false
      const piano = perIdPiano.get(l.pianoId)
      const tpl = piano?.sedute[l.indiceSeduta]
      if (!tpl?.esercizi.some((pr) => pr.esercizioId === esercizioId && pr.ruolo === 'skill' && pr.skill === skill)) return false
      const dal = piano?.skillDal?.[skill]
      return !dal || l.data >= dal
    })
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((l) => l.serie)
}

/**
 * Applica un nuovo passo al piano attivo: sostituisce, in ogni seduta, solo la voce 'skill' di quella skill
 * (esercizio e obiettivo; serie invariate). Il piano resta lo stesso (stesso id): mesociclo e storico continuano.
 * Se il nuovo passo era già in seduta (es. come propedeutica) quella voce viene tolta.
 */
export function avanzaSkillNelPiano(piano: Piano, id: SkillId, nuovoPasso: number, data?: string): Piano {
  const skill = SKILL[id]
  if (!skill || !Number.isInteger(nuovoPasso) || nuovoPasso < 0 || nuovoPasso >= skill.passi.length) return piano
  return {
    ...piano,
    ...(data ? { skillDal: { ...piano.skillDal, [id]: data } } : {}),
    sedute: piano.sedute.map((s) => {
      const i = s.esercizi.findIndex((pr) => pr.skill === id && pr.ruolo === 'skill')
      if (i < 0) return s
      const vecchio = s.esercizi[i]
      const nuovo = { ...prescrizionePasso(skill, nuovoPasso), serie: vecchio.serie }
      if (vecchio.nota?.startsWith(RISC_SKILL)) nuovo.nota = `${RISC_SKILL} ${nuovo.nota}`
      return { ...s, esercizi: s.esercizi.flatMap((pr, k) => (k === i ? [nuovo] : pr.esercizioId === nuovo.esercizioId ? [] : [pr])) }
    }),
  }
}

/** Skill del profilo allenabili (max 2), con il passo da cui partire; le altre generano un avviso. */
function skillAttive(p: Profilo, livelli: LivelliSkill | undefined, avviso: (t: string) => void): { skill: Skill; passo: number }[] {
  const ids = [...new Set(Array.isArray(p.skill) ? p.skill : [])]
    .filter((id): id is SkillId => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SKILL, id))
    .slice(0, 2)
  const out: { skill: Skill; passo: number }[] = []
  // alternative per chi deve saltare una skill per un infortunio: quelle che non caricano le zone indicate
  const compatibili = (escluso: SkillId) => {
    const nomi = Object.values(SKILL)
      .filter((s) => s.id !== escluso && !ids.includes(s.id) && !motivoSkillEsclusa(s, p) && RANGO[s.livelloMinimo] <= (RANGO[p.esperienza] ?? 0))
      .map((s) => s.nome)
    return nomi.length ? ` Skill compatibili con le zone indicate: ${nomi.join(', ')}.` : ''
  }
  for (const id of ids) {
    const skill = SKILL[id]
    const passo = normalizzaPasso(skill, livelli?.[id])
    const m = motivoSkillEsclusa(skill, p)
    if (m) {
      avviso(m.startsWith('Serve')
        ? `${skill.nome}: skill saltata. ${m}: aggiungi l’attrezzatura nel profilo per allenarla.`
        : `${skill.nome}: skill saltata. ${m}: riprendila solo con il via libera di un professionista sanitario (medico o fisioterapista).${compatibili(skill.id)}`)
      continue
    }
    const mp = motivoPassoDettaglio(skill, passo, p)
    if (mp) {
      // infortunio: niente "rifai il test" (il livello è giusto), serve il via libera sanitario; altrimenti attrezzi o test
      avviso(mp.zona
        ? `${skill.nome}: skill saltata perché ${mp.testo}. Riprendila solo con il via libera del medico o del fisioterapista.${compatibili(skill.id)}`
        : `${skill.nome}: skill saltata perché ${mp.testo}. Rifai il test nel profilo o scegli un’altra skill.`)
      continue
    }
    out.push({ skill, passo })
  }
  return out
}

/** Skill a braccia tese: 2–3 volte a settimana, almeno 48 h tra una seduta e l'altra (revisione PT, T3). */
export const BRACCIA_TESE = new Set<SkillId>(['planche', 'front_lever', 'back_lever', 'bandiera', 'l_sit'])

interface Assegnazione { id: SkillId; pratica?: boolean }

/**
 * Sedute che ospitano ogni skill (revisione PT, T3):
 * - prima le sedute che allenano il gruppo àncora, poi le più scariche; 2 sedute (3 con una sola skill e sedute affini);
 * - skill a braccia tese mai in sedute consecutive quando i giorni sono 4 o più (≥ 48 h);
 * - verticale: in più, pratiche brevi nelle altre sedute fino a 3–4 a settimana.
 */
function assegnaSkill(modello: { focus: Gruppo[] }[], attive: { skill: Skill }[], giorni: number): Assegnazione[][] {
  const out = modello.map(() => [] as Assegnazione[])
  const n = modello.length
  const maxPiene = attive.length > 1 ? 2 : 3
  for (const { skill } of attive) {
    const id = skill.id
    const scelte: number[] = []
    const vicina = (i: number) => BRACCIA_TESE.has(id) && giorni >= 4 && scelte.some((j) => Math.abs(i - j) === 1)
    const affine = (i: number) => modello[i].focus.includes(ANCORA_SKILL[id])
    const ordine = modello.map((_, i) => i).sort((x, y) => Number(affine(y)) - Number(affine(x)) || out[x].length - out[y].length || x - y)
    // 1) sedute affini (fino al massimo); 2) se non bastano per arrivare a 2, le altre; 3) ultima risorsa: anche consecutive
    for (const i of ordine) if (scelte.length < maxPiene && affine(i) && !vicina(i)) scelte.push(i)
    for (const i of ordine) if (scelte.length < 2 && !scelte.includes(i) && !vicina(i)) scelte.push(i)
    for (const i of ordine) if (scelte.length < Math.min(2, n) && !scelte.includes(i)) scelte.push(i)
    for (const i of scelte) out[i].push({ id })
  }
  // verticale: pratiche brevi (solo il passo, 2 serie) nelle sedute senza blocco, fino a 3–4 a settimana
  const vert = attive.find((a) => a.skill.id === 'verticale')
  if (vert) {
    const obiettivo = Math.min(n, 4)
    const libere = modello.map((_, i) => i).filter((i) => !out[i].some((a) => a.id === 'verticale')).sort((x, y) => out[x].length - out[y].length || x - y)
    let tot = n - libere.length
    for (const i of libere) {
      if (tot >= obiettivo) break
      out[i].push({ id: 'verticale', pratica: true })
      tot++
    }
  }
  return out
}

const GRUPPI_VOLUME = new Set<Gruppo>([...MAGGIORI, ...MINORI])
/**
 * Serie equivalenti di una voce del blocco skill, per gruppo (revisione PT, T2/T4):
 * tenute a braccia tese = ½ serie per il gruppo àncora (la planche anche ½ per il petto), L-sit = 1 per l'addome,
 * passi dinamici (pistol, HSPU, muscle-up) = 1; propedeutiche di forza ½ (tenute) o 1; potenziamento come le serie generiche;
 * attivazione e mobilità 0.
 */
function creditoSkill(pr: Prescrizione): [Gruppo, number][] {
  const e = perId.get(pr.esercizioId)
  if (!e || !pr.skill || !pr.ruolo) return []
  if (pr.ruolo === 'skill') {
    if (pr.skill === 'l_sit') return [['addome', pr.serie]]
    if (e.isometrico) return [[ANCORA_SKILL[pr.skill], pr.serie * 0.5], ...(pr.skill === 'planche' ? [['petto', pr.serie * 0.5] as [Gruppo, number]] : [])]
    return GRUPPI_VOLUME.has(e.gruppo) ? [[e.gruppo, pr.serie]] : []
  }
  if (diAttivazione(e) || !GRUPPI_VOLUME.has(e.gruppo)) return []
  return [[e.gruppo, pr.serie * (e.isometrico ? 0.5 : 1)]]
}
const sommaCrediti = (l: Prescrizione[], into = new Map<Gruppo, number>()) => {
  for (const pr of l) for (const [g, n] of creditoSkill(pr)) into.set(g, (into.get(g) ?? 0) + n)
  return into
}
/** Pike e piegamenti in verticale: con la planche al massimo uno per seduta (spalla anteriore già molto carica). */
const PIKE = /pike|handstand|hspu|verticale/i
/** Tenute che contano come spinta o tirata nell'equilibrio settimanale (mezza serie). */
export const LEVE_SPINTA_TIRATA = new Set<SkillId>(['planche', 'front_lever', 'back_lever'])
/** Regressioni dei piegamenti (inclinati, sulle ginocchia, al muro). */
const REGRESSIONI = /incline push|knee push|push.?ups? on knees|wall push|kneeling push/i

const minutiPrescrizioni = (l: Prescrizione[]) => l.reduce((a, pr) => a + (pr.serie * (pr.recuperoSec + 40)) / 60, 0)

// ---------------------------------------------------------------------------
// Generatore
// ---------------------------------------------------------------------------

interface Voce { gruppo: Gruppo; serie: number; scelti: Esercizio[]; occorrenza: number }

/**
 * @param livelli passo corrente per skill (da `leggiLivelliSkill`); una skill del profilo senza livello parte dalle propedeutiche.
 */
export function generaPiano(p: Profilo, es: Esercizio[], seed?: number, livelli?: LivelliSkill): Piano {
  const s = seed ?? seedDaProfilo(p)
  const rng = mulberry32(s)
  const avvisi: string[] = []
  const avviso = (t: string) => { if (!avvisi.includes(t)) avvisi.push(t) }
  const infortuni = p.infortuni ?? []
  const liv: Livello = RANGO[p.esperienza] === undefined ? 'principiante' : p.esperienza
  const giorni = Math.min(6, Math.max(2, Math.round(Number(p.giorni) || 3)))
  const durataMin = Number(p.durataMin) > 0 ? Number(p.durataMin) : 60
  const prof: Profilo = { ...p, esperienza: liv }

  if (!p.dotazione || p.dotazione.length === 0) avviso('Nessuna attrezzatura indicata: ho considerato solo esercizi a corpo libero.')
  if (infortuni.length > 0) {
    avviso(`Hai indicato fastidi o infortuni (${infortuni.join(', ').replace(/_/g, ' ')}): ho escluso tutti gli esercizi che caricano queste zone. Prima di iniziare chiedi un parere a un professionista sanitario (medico o fisioterapista) e fermati se compare dolore.`)
  }

  const preferisciCaliProfilo = dotazioneEffettiva(p).includes('corpo_libero')
  // --- skill di calisthenics: quali, in quali sedute, quanto tempo occupano ---
  const attive = skillAttive(prof, livelli, avviso)

  const pool = es.filter((e) => idoneoPrincipale(e, prof))
  const poolGruppo = new Map<Gruppo, Esercizio[]>()
  for (const e of pool) {
    const l = poolGruppo.get(e.gruppo) ?? []
    l.push(e)
    poolGruppo.set(e.gruppo, l)
  }
  if (p.obiettivo === 'forza') {
    const stacchi = pool.filter((e) => e.gruppo === 'lombari' && e.pattern === 'hinge' && e.attrezzo === 'bilanciere' && STACCHI_FORZA.test(e.nomeEn))
    if (stacchi.length) poolGruppo.set('femorali', [...(poolGruppo.get('femorali') ?? []), ...stacchi])
  }
  const mobilita = es.filter((e) => idoneoMobilita(e, prof))

  // --- volume settimanale obiettivo ---
  const [vMin, vMax] = rangeVolume(p.obiettivo, liv)
  const meta = Math.round((vMin + vMax) / 2)
  const targetMaggiori = p.obiettivo === 'dimagrimento' ? Math.max(vMin, Math.round(meta * 0.8)) : meta
  const targetMinori = p.obiettivo === 'dimagrimento' ? Math.max(4, Math.round(VOLUME_MINORI[liv] * 0.8)) : VOLUME_MINORI[liv]

  const { split, sedute: modello } = sceltaSplit(giorni)
  const skillSeduta = assegnaSkill(modello, attive, giorni)
  // blocchi skill calcolati una volta sola con la rotazione reale delle sedute: gli stessi per la durata e per la scheda
  const occSkill = new Map<SkillId, number>()
  const blocchiSeduta: Prescrizione[][] = modello.map((_, si) => {
    const out: Prescrizione[] = []
    const esclusi = new Set<string>()
    const piene = skillSeduta[si].filter((a) => !a.pratica).length
    for (const a of skillSeduta[si]) {
      const att = attive.find((x) => x.skill.id === a.id)!
      const occ = occSkill.get(a.id) ?? 0
      if (!a.pratica) occSkill.set(a.id, occ + 1)
      const b = bloccoSkill(att.skill, att.passo, prof, 1, { breve: piene > 1, pratica: a.pratica, indice: occ, esclusi })
      for (const pr of b) esclusi.add(pr.esercizioId)
      out.push(...b)
    }
    return out
  })
  // il blocco conta nella durata e nel volume: le sue serie equivalenti prendono il posto di altrettante serie generiche
  const budget = blocchiSeduta.map((b) => durataMin - minutiPrescrizioni(b))
  const credito = sommaCrediti(blocchiSeduta.flat())
  const toccati = new Set([...credito].filter(([, n]) => n > 0).map(([g]) => g))
  const target = new Map<Gruppo, number>()
  for (const g of [...MAGGIORI, ...MINORI]) {
    if ((poolGruppo.get(g) ?? []).length === 0) {
      avviso(`Nessun esercizio adatto per ${g} con la tua attrezzatura${infortuni.length ? ' e gli infortuni indicati' : ''}: questo gruppo verrà allenato solo indirettamente.`)
      continue
    }
    target.set(g, Math.max(0, Math.round((MAGGIORI.includes(g) ? targetMaggiori : targetMinori) - (credito.get(g) ?? 0))))
  }
  // minimo settimanale (generico + blocco): i gruppi allenati dalla skill possono scendere a vMin − 2, gli altri no
  const minimoTotale = (g: Gruppo) => (MAGGIORI.includes(g) ? (toccati.has(g) ? vMin - 2 : vMin) : 2)
  const pavimentoBase = (g: Gruppo) => Math.max(0, minimoTotale(g) - Math.round(credito.get(g) ?? 0))
  // calisthenics: le tirate non scendono sotto le spinte (petto e metà delle spalle) nemmeno quando manca il tempo
  const pavimentoGen = (g: Gruppo) => {
    if (g !== 'dorso' || !preferisciCaliProfilo) return pavimentoBase(g)
    const tot = (x: Gruppo) => (target.get(x) ?? 0) + (credito.get(x) ?? 0)
    return Math.max(pavimentoBase(g), Math.min(vMax, Math.ceil(tot('petto') + 0.5 * tot('spalle') - (credito.get('dorso') ?? 0))))
  }
  // spalla anteriore (planche, verticale, pike): al massimo ~20 serie equivalenti a settimana, contando metà delle spinte per il petto
  if ((credito.get('spalle') ?? 0) > 0 && target.has('spalle')) {
    const fronte = () => (target.get('spalle') ?? 0) + (credito.get('spalle') ?? 0) + 0.5 * ((target.get('petto') ?? 0) + (credito.get('petto') ?? 0))
    while (fronte() > 20 && (target.get('spalle') ?? 0) > 0) target.set('spalle', (target.get('spalle') ?? 0) - 1)
  }
  // calisthenics: le tirate almeno quanto le spinte (petto e metà delle spalle, blocco skill compreso)
  if (preferisciCaliProfilo && target.has('dorso')) {
    const tot = (g: Gruppo) => (target.get(g) ?? 0) + (credito.get(g) ?? 0)
    const spinte = tot('petto') + 0.5 * tot('spalle')
    target.set('dorso', Math.max(target.get('dorso') ?? 0, Math.min(vMax, Math.ceil(spinte - (credito.get('dorso') ?? 0)))))
  }
  /** Gruppi di spinta ridotti per tenere le tirate almeno pari alle spinte. */
  const tagliatiEquilibrio = new Set<Gruppo>()
  /** Gruppi a cui il tempo (blocco skill compreso) ha tolto serie: solo per loro l'avviso di volume parla del blocco skill. */
  const tagliatiTempo = new Set<Gruppo>()
  /** Gruppi tagliati perché la seduta non ci starebbe nella durata nemmeno senza il blocco skill. */
  const tagliatiDurata = new Set<Gruppo>()

  // --- distribuzione delle serie nelle sedute ---
  const distribuisci = (): Map<Gruppo, number>[] => {
    const out = modello.map(() => new Map<Gruppo, number>())
    // prima i gruppi maggiori, distribuiti in modo uniforme; poi i minori nelle sedute più scariche
    for (const [g, t] of target) {
      const idx = modello.map((m, i) => (m.focus.includes(g) ? i : -1)).filter((i) => i >= 0)
      const n = idx.length
      const k = Math.min(n, Math.floor(t / 2))
      if (k === 0) continue
      const quote = Array.from({ length: k }, (_, j) => Math.floor(t / k) + (j < t % k ? 1 : 0))
      if (MAGGIORI.includes(g)) {
        quote.forEach((q, j) => out[idx[Math.floor((j * n) / k)]].set(g, q))
        continue
      }
      const libere = [...idx]
      for (const q of quote) {
        libere.sort((a, b) => durataStimata(out[a]) - durataStimata(out[b]) || a - b)
        out[libere.shift()!].set(g, q)
      }
    }
    return out
  }
  const cardioMin = p.obiettivo === 'dimagrimento' ? 20 : 0
  const durataStimata = (m: Map<Gruppo, number>) =>
    [...m].reduce((acc, [g, n]) => acc + (n * (recuperoStimato(g, p.obiettivo) + 40)) / 60, 0) + cardioMin

  // Riduce il volume verso il minimo efficace finché le sedute entrano nel tempo disponibile.
  let alloc = distribuisci()
  for (let guard = 0; guard < 500; guard++) {
    const ordine = alloc.map((m, i) => ({ i, d: durataStimata(m) })).filter((x) => x.d > budget[x.i]).sort((a, b) => b.d - a.d)
    let ridotto = false
    for (const { i } of ordine) {
      const cand = [...alloc[i].keys()].filter((g) => (target.get(g) ?? 0) > pavimentoGen(g))
      if (cand.length === 0) continue
      // prima il gruppo àncora della skill e i sinergici (già allenati dal blocco), poi gli altri
      cand.sort((a, b) => {
        const t = Number(toccati.has(b)) - Number(toccati.has(a))
        if (t !== 0) return t
        const d = ((target.get(b) ?? 0) - pavimentoGen(b)) - ((target.get(a) ?? 0) - pavimentoGen(a))
        return d !== 0 ? d : Number(MAGGIORI.includes(a)) - Number(MAGGIORI.includes(b))
      })
      target.set(cand[0], (target.get(cand[0]) ?? 0) - 1)
      // colpa del blocco solo se, senza il blocco, la seduta ci sarebbe stata con queste serie
      if (blocchiSeduta[i].length) (durataStimata(alloc[i]) <= durataMin ? tagliatiTempo : tagliatiDurata).add(cand[0])
      ridotto = true
      break
    }
    if (!ridotto) break
    alloc = distribuisci()
  }

  // --- selezione esercizi ---
  const usatiSettimana = new Map<string, number>()
  const caricabile = dotazioneEffettiva(p).some((d) => d === 'palestra' || d === 'manubri' || d === 'kettlebell')
  // "Corpo libero" indicato (o nessuna dotazione): spinte, tirate e core di calisthenics prevalgono; le gambe restano ai pesi se ci sono
  const preferisciCali = dotazioneEffettiva(p).includes('corpo_libero')
  const occorrenze = new Map<Gruppo, number>()
  /** Seduta con la planche: pike e piegamenti in verticale già presenti (massimo uno). */
  const vietaPike = { attivo: false, n: 0 }
  const punteggio = (e: Esercizio) => {
    let sc = 0
    if (CLASSICI.has(e.nomeEn)) sc += 4
    sc += e.immagini.length >= 2 || e.posa ? 2 : -3
    if (preferisciCali && e.calisthenics && !ARTI_INFERIORI.has(e.gruppo) && (PUSH_PULL_CORE.has(e.pattern) || e.gruppo === 'addome')) sc += 8
    // con attrezzi caricabili si preferiscono esercizi con sovraccarico; il corpo libero resta per i classici (trazioni, dip)
    sc += caricabile && e.attrezzo === 'corpo_libero' ? 0 : PUNTEGGIO_ATTREZZO[e.attrezzo] ?? 0
    if (p.obiettivo === 'forza' && e.attrezzo === 'bilanciere' && isComposto(e)) sc += 1.5
    if (p.obiettivo === 'forza' && STACCHI_FORZA.test(e.nomeEn)) sc += 3
    if (caricabile && e.attrezzo === 'corpo_libero' && ARTI_INFERIORI.has(e.gruppo)) sc -= 4
    if (SCONSIGLIATI.has(e.nomeEn)) sc -= 6
    // a corpo libero senza pesi: per le gambe meglio il lavoro monopodalico (affondi, bulgaro, stacco a una gamba)
    if (preferisciCali && !caricabile && e.calisthenics && ARTI_INFERIORI.has(e.gruppo)) sc += 3
    // forza con calisthenics: niente regressioni sotto il proprio livello (piegamenti inclinati o sulle ginocchia)
    if (p.obiettivo === 'forza' && preferisciCali && liv !== 'principiante' && REGRESSIONI.test(e.nomeEn)) sc -= 8
    if (vietaPike.attivo && vietaPike.n >= 1 && PIKE.test(`${e.id} ${e.nomeEn}`)) sc -= 50
    if (e.categoria === 'strength' || e.categoria === 'powerlifting') sc += 1
    if (e.pattern === 'pliometria' || e.pattern === 'olimpico') sc -= p.obiettivo === 'forza' ? 1 : 3
    if (/chains|bands|reverse band|board|pin|speed/i.test(e.nomeEn)) sc -= 2
    sc -= (usatiSettimana.get(e.id) ?? 0) * 5
    return sc + rng()
  }
  const migliore = (lista: Esercizio[]) => {
    let best: Esercizio | undefined
    let bestSc = -Infinity
    for (const e of lista) {
      const sc = punteggio(e)
      if (sc > bestSc) { bestSc = sc; best = e }
    }
    return best
  }
  const chiave = (e: Esercizio) => `${e.pattern}|${e.attrezzo}`
  const scegli = (g: Gruppo, indice: number, occ: number, esclusi: Set<string>, firme: Set<string> = new Set()): Esercizio | undefined => {
    const tutti = (poolGruppo.get(g) ?? []).filter((e) => !esclusi.has(e.id))
    if (tutti.length === 0) return undefined
    // niente quasi-doppioni nella stessa seduta (es. squat con bilanciere + squat frontale): stesso pattern e stesso attrezzo
    const diversi = tutti.filter((e) => !(isComposto(e) && firme.has(chiave(e))))
    const disponibili = diversi.length ? diversi : tutti
    const slots = [...(SLOT[g] ?? [{ pattern: [] }])]
    if (ALTERNA.has(g) && occ % 2 === 1 && slots.length > 1) [slots[0], slots[1]] = [slots[1], slots[0]]
    const slot = slots[indice % slots.length]
    const perPattern = disponibili.filter((e) => slot.pattern.includes(e.pattern))
    const esatti = perPattern.filter((e) => slot.composto === undefined || isComposto(e) === slot.composto)
    return migliore(esatti.length ? esatti : perPattern.length ? perPattern : disponibili)
  }

  const volumeSlot = new Map<Gruppo, number>()
  const sedute: SedutaTpl[] = modello.map((m, si) => {
    const voci: Voce[] = []
    const presi = new Set<string>()
    const blocchi = blocchiSeduta[si]
    for (const pr of blocchi) presi.add(pr.esercizioId) // niente doppioni nella parte generica
    vietaPike.attivo = blocchi.some((pr) => pr.skill === 'planche')
    vietaPike.n = blocchi.filter((pr) => pr.skill !== 'verticale' && PIKE.test(pr.esercizioId)).length
    const firme = new Set<string>()
    const prendi = (e: Esercizio) => { presi.add(e.id); if (isComposto(e)) firme.add(chiave(e)); if (PIKE.test(`${e.id} ${e.nomeEn}`)) vietaPike.n++ }
    for (const g of m.focus) {
      const serie = alloc[si].get(g) ?? 0
      if (serie <= 0) continue
      const occ = occorrenze.get(g) ?? 0
      occorrenze.set(g, occ + 1)
      const nEs = Math.max(1, Math.min(Math.ceil(serie / 4), Math.floor(serie / 2)))
      const v: Voce = { gruppo: g, serie, scelti: [], occorrenza: occ }
      for (let i = 0; i < nEs; i++) {
        const e = scegli(g, i, occ, presi, firme)
        if (!e) break
        // non aggiungere pliometria/olimpici solo per spezzare il volume se gli esercizi già scelti possono assorbirlo
        if (i > 0 && tipoEsercizio(e) === 'potenza' && p.obiettivo !== 'forza' && serie <= 5 * v.scelti.length) break
        v.scelti.push(e)
        prendi(e)
      }
      if (v.scelti.length) voci.push(v)
    }
    const conta = () => voci.reduce((a, v) => a + v.scelti.length, 0)

    // (a) suddivide il volume di un gruppo su più esercizi
    const esauriti = new Set<Gruppo>()
    for (let guard = 0; conta() < 3 && guard < 20; guard++) {
      const v = [...voci].sort((a, b) => b.serie - a.serie).find((x) => !esauriti.has(x.gruppo) && x.serie >= 2 * (x.scelti.length + 1))
      if (!v) break
      const e = scegli(v.gruppo, v.scelti.length, v.occorrenza, presi, firme)
      if (!e) { esauriti.add(v.gruppo); continue }
      v.scelti.push(e)
      prendi(e)
    }
    // (b) aggiunge lavoro per il core
    if (conta() < 3) {
      const e = scegli('addome', 0, 0, presi, firme)
      if (e) {
        const v = voci.find((x) => x.gruppo === 'addome')
        if (v) { v.scelti.push(e); v.serie += 2 } else voci.push({ gruppo: 'addome', serie: 2, scelti: [e], occorrenza: 0 })
        prendi(e)
      }
    }
    // (c) completa con esercizi di mobilità pertinenti
    const mob: Esercizio[] = []
    if (conta() < 3) {
      const muscoli = new Set(m.focus.flatMap((g) => MUSCOLI_GRUPPO[g] ?? []))
      while (conta() + mob.length < 3) {
        const cand = mobilita.filter((e) => !presi.has(e.id))
        if (cand.length === 0) break
        let best: Esercizio | undefined
        let bestSc = -Infinity
        for (const e of cand) {
          const sc = (e.primari.some((x) => muscoli.has(x)) ? 5 : 0) + (e.immagini.length >= 2 ? 2 : 0) + (e.attrezzo === 'corpo_libero' ? 1 : 0) - (usatiSettimana.get(e.id) ?? 0) * 3 + rng()
          if (sc > bestSc) { bestSc = sc; best = e }
        }
        if (!best) break
        mob.push(best)
        presi.add(best.id)
      }
      avviso(infortuni.length > 0
        ? `${m.nome}: pochi esercizi sicuri disponibili, ho aggiunto esercizi di mobilità. Chiedi a un professionista sanitario (fisioterapista o medico) come reintrodurre gradualmente il carico sulle zone indicate.`
        : `${m.nome}: con l'attrezzatura indicata ci sono pochi esercizi disponibili, ho aggiunto esercizi di mobilità. Valuta di aggiungere elastici o manubri.`)
    }

    // serie per esercizio (2–5)
    const elenco: { e: Esercizio; serie: number; ordineGruppo: number; gruppo: Gruppo }[] = []
    for (const v of voci) {
      const n = v.scelti.length
      const totale = Math.min(v.serie, 5 * n)
      v.scelti.forEach((e, j) => {
        const serie = Math.min(5, Math.max(2, Math.floor(totale / n) + (j < totale % n ? 1 : 0)))
        elenco.push({ e, serie, ordineGruppo: m.focus.indexOf(v.gruppo), gruppo: v.gruppo })
      })
    }
    for (const e of mob) elenco.push({ e, serie: 2, ordineGruppo: 99, gruppo: 'mobilita' })
    // potenza → multiarticolari → isolamenti → core → mobilità; nello stesso gruppo, pesi liberi prima delle macchine
    elenco.sort((a, b) =>
      ORDINE_TIPO[tipoEsercizio(a.e)] - ORDINE_TIPO[tipoEsercizio(b.e)] || a.ordineGruppo - b.ordineGruppo || rangoAttrezzo(a.e.attrezzo) - rangoAttrezzo(b.e.attrezzo))

    let primoComposto = true
    const patternPesanti = new Set<Pattern>()
    const esercizi: Prescrizione[] = elenco.map(({ e, serie }, i) => {
      const primo = primoComposto && tipoEsercizio(e) === 'composto'
      if (primo) primoComposto = false
      const principale = tipoEsercizio(e) === 'composto' && PATTERN_PRINCIPALI.has(e.pattern) && CARICO_ESTERNO.has(e.attrezzo) && !patternPesanti.has(e.pattern)
      if (principale) patternPesanti.add(e.pattern)
      const base = prescrivi(e, prof, primo, principale)
      usatiSettimana.set(e.id, (usatiSettimana.get(e.id) ?? 0) + 1)
      const pr: Prescrizione = { esercizioId: e.id, serie, ...base }
      if (i === 0) {
        const risc = blocchi.length ? 'Prima: 2–3 serie di avvicinamento con carico crescente.' : 'Prima: 5–10 minuti di riscaldamento generale e 2–3 serie di avvicinamento con carico crescente.'
        pr.nota = pr.nota ? `${risc} ${pr.nota}` : risc
      }
      return pr
    })

    // --- blocco skill in testa, potenziamento all'inizio della parte principale; poi si rientra nella durata ---
    let generico = esercizi.map((pr, i) => ({ pr, e: elenco[i].e, gruppo: elenco[i].gruppo }))
    const testa = blocchi.filter((pr) => pr.ruolo !== 'potenziamento')
    const potenziamento = blocchi.filter((pr) => pr.ruolo === 'potenziamento')
    if (testa.length) testa[0] = { ...testa[0], nota: testa[0].nota ? `${RISC_SKILL} ${testa[0].nota}` : RISC_SKILL }
    if (blocchi.length) {
      const cardio = p.obiettivo === 'dimagrimento' ? 20 : 0
      const totale = () => minutiPrescrizioni([...testa, ...potenziamento, ...generico.map((x) => x.pr)]) + cardio
      // accessori = isolamenti dei gruppi minori (non i polpacci: spesso l'unico lavoro per loro), core e mobilità
      const accessorio = (x: { e: Esercizio; gruppo: Gruppo | 'mobilita' }) =>
        x.gruppo === 'mobilita' || ['core', 'mobilita'].includes(tipoEsercizio(x.e)) || (tipoEsercizio(x.e) === 'isolamento' && !MAGGIORI.includes(x.gruppo as Gruppo) && x.gruppo !== 'polpacci')
      // il blocco skill è la causa dei tagli solo se la parte generica, da sola, ci sarebbe stata
      const segna = minutiPrescrizioni(generico.map((x) => x.pr)) + cardio <= durataMin ? tagliatiTempo : tagliatiDurata
      for (let guard = 0; guard < 100 && totale() > durataMin; guard++) {
        // 1) accessori generici (dall'ultimo), tenendo almeno 2 esercizi generici
        const idx = generico.map(accessorio).lastIndexOf(true)
        if (idx >= 0 && generico.length > 2) { generico = generico.filter((_, k) => k !== idx); continue }
        // 2) una serie in meno agli esercizi generici più voluminosi (min 2) dei gruppi già allenati dalla skill o minori:
        //    i gruppi maggiori che la skill non tocca restano al loro volume
        const togli = (x: (typeof generico)[number]) => {
          generico = generico.map((y) => (y === x ? { ...y, pr: { ...y.pr, serie: y.pr.serie - 1 } } : y))
          if (x.gruppo !== 'mobilita') segna.add(x.gruppo)
        }
        const piuSerie = (l: typeof generico) => [...l].filter((x) => x.pr.serie > 2).sort((a, b) => b.pr.serie - a.pr.serie)[0]
        const grande = piuSerie(generico.filter((x) => x.gruppo === 'mobilita' || toccati.has(x.gruppo) || !MAGGIORI.includes(x.gruppo)))
        if (grande) { togli(grande); continue }
        // 3) potenziamento (gruppo àncora) a 2 serie  4) poi anche gli altri gruppi  5) via il potenziamento
        // (le serie tolte al blocco erano già contate nel volume dei loro gruppi)
        const tagga = (pr: Prescrizione) => { for (const [g] of creditoSkill(pr)) segna.add(g) }
        const iPot = potenziamento.findIndex((pr) => pr.serie > 2)
        if (iPot >= 0) { tagga(potenziamento[iPot]); potenziamento[iPot] = { ...potenziamento[iPot], serie: 2 }; continue }
        const altro = piuSerie(generico)
        if (altro) { togli(altro); continue }
        if (potenziamento.length) { tagga(potenziamento.pop()!); continue }
        // 6) via una propedeutica di forza, solo se c'è il passo (al livello -1 la base di forza resta; l'attivazione resta sempre:
        //    è breve e prepara spalle e polsi)  7) passo da 4 a 3 serie (mai sotto 3)
        const iProp = testa.findIndex((pr) => pr.ruolo === 'propedeutica' && !diAttivazione(perId.get(pr.esercizioId)!))
        if (iProp >= 0 && testa.some((pr) => pr.ruolo === 'skill')) { tagga(testa[iProp]); testa.splice(iProp, 1); continue }
        const iPasso = testa.findIndex((pr) => pr.ruolo === 'skill' && pr.serie > 3)
        if (iPasso >= 0) { tagga(testa[iPasso]); testa[iPasso] = { ...testa[iPasso], serie: 3 }; continue }
        // 8) ultima risorsa: un esercizio generico, tenendone almeno 2
        if (generico.length > 2) {
          // prima un secondo esercizio dello stesso gruppo (dall'ultimo): così nessun gruppo resta senza lavoro
          const doppio = generico.map((x) => generico.filter((y) => y.gruppo === x.gruppo).length > 1).lastIndexOf(true)
          const k = doppio >= 0 ? doppio : generico.length - 1
          if (generico[k].gruppo !== 'mobilita') segna.add(generico[k].gruppo as Gruppo)
          generico = generico.filter((_, j) => j !== k)
          continue
        }
        break
      }
    }
    // volume: serie generiche (la pliometria non conta) + serie equivalenti del blocco skill rimasto
    for (const x of generico) if (x.e.pattern !== 'pliometria') volumeSlot.set(x.gruppo, (volumeSlot.get(x.gruppo) ?? 0) + x.pr.serie)
    sommaCrediti([...testa, ...potenziamento], volumeSlot)

    const sed: SedutaTpl = { nome: m.nome, focus: [...m.focus], esercizi: [...testa, ...potenziamento, ...generico.map((x) => x.pr)] }
    if (p.obiettivo === 'dimagrimento') {
      const opzioni = CARDIO.filter((c) => (!c.palestra || dotazioneEffettiva(p).includes('palestra')) && !c.evita.some((z) => infortuni.includes(z)))
      const c = opzioni[(si + Math.floor(rng() * opzioni.length)) % opzioni.length]
      sed.cardio = { tipo: c.tipo, minuti: 20, intensita: c.intensita }
    }
    return sed
  })

  const fmtSerie = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','))
  // --- spinte ≤ tirate nelle schede di calisthenics (equilibrio della spalla, revisione PT T1) ---
  // serie equivalenti: le tenute di planche e leve valgono mezza serie; le altre tenute del blocco (verticale, L-sit,
  // bandiera, appoggi) sono sostegno statico, non spinte o tirate; l'attivazione non conta
  if (preferisciCali) {
    const es = (pr: Prescrizione) => perId.get(pr.esercizioId)
    const peso = (pr: Prescrizione) => {
      const e = es(pr)
      if (!e || (pr.ruolo === 'propedeutica' && diAttivazione(e))) return 0
      if (pr.ruolo && e.isometrico) return pr.skill && LEVE_SPINTA_TIRATA.has(pr.skill) ? 0.5 : 0
      return 1
    }
    const somma = (re: RegExp) => sedute.reduce((a, sd) => a + sd.esercizi.filter((pr) => re.test(es(pr)?.pattern ?? '')).reduce((b, pr) => b + pr.serie * peso(pr), 0), 0)
    type Pos = { si: number; k: number }
    const cerca = (re: RegExp, ok: (pr: Prescrizione, si: number) => boolean, meglio: (a: number, b: number) => boolean): Pos | undefined => {
      let best: Pos | undefined
      sedute.forEach((sd, si) => sd.esercizi.forEach((pr, k) => {
        if (!re.test(es(pr)?.pattern ?? '') || !ok(pr, si)) return
        if (!best || meglio(pr.serie, sedute[best.si].esercizi[best.k].serie)) best = { si, k }
      }))
      return best
    }
    const cambia = (x: Pos, d: number) => {
      const pr = sedute[x.si].esercizi[x.k]
      const g = es(pr)!.gruppo
      if (d < 0) tagliatiEquilibrio.add(g)
      volumeSlot.set(g, (volumeSlot.get(g) ?? 0) + d * peso(pr))
      if (pr.serie + d <= 0) sedute[x.si].esercizi.splice(x.k, 1)
      else sedute[x.si].esercizi[x.k] = { ...pr, serie: pr.serie + d }
    }
    const durata = (si: number) => minutiPrescrizioni(sedute[si].esercizi) + (sedute[si].cardio?.minuti ?? 0)
    // nuovo esercizio con la sua prescrizione, stesse serie; resta l'eventuale nota di riscaldamento
    const sostituisci = (vecchio: Prescrizione, e: Esercizio): Prescrizione => {
      const nuovo = prescrivi(e, prof, false, false)
      const risc = vecchio.nota?.match(/^Prima: [^.]*\./)?.[0]
      return { esercizioId: e.id, serie: vecchio.serie, ...nuovo, ...(risc ? { nota: nuovo.nota ? `${risc} ${nuovo.nota}` : risc } : {}) }
    }
    // il volume settimanale di un gruppo resta sopra il minimo, se possibile
    const restaSopra = (pr: Prescrizione, d: number) => { const g = es(pr)!.gruppo; return (volumeSlot.get(g) ?? 0) - d >= minimoTotale(g) }
    const versoTirata = (pe: Pos | undefined) => {
      const tir = pe && (poolGruppo.get('dorso') ?? []).filter((e) => /^tirata_/.test(e.pattern) && !sedute[pe.si].esercizi.some((x) => x.esercizioId === e.id))
        .sort((a, b) => (usatiSettimana.get(a.id) ?? 0) - (usatiSettimana.get(b.id) ?? 0))[0]
      if (!pe || !tir) return false
      const vecchio = sedute[pe.si].esercizi[pe.k]
      const gv = es(vecchio)!.gruppo
      tagliatiEquilibrio.add(gv)
      volumeSlot.set(gv, (volumeSlot.get(gv) ?? 0) - vecchio.serie)
      volumeSlot.set('dorso', (volumeSlot.get('dorso') ?? 0) + vecchio.serie)
      usatiSettimana.set(tir.id, (usatiSettimana.get(tir.id) ?? 0) + 1)
      sedute[pe.si].esercizi[pe.k] = sostituisci(vecchio, tir)
      return true
    }
    const almeno3 = (si: number) => sedute[si].esercizi.filter((x) => !x.ruolo).length >= 3
    for (let guard = 0; guard < 100 && somma(/^spinta_/) > somma(/^tirata_/); guard++) {
      // 1) una serie in meno alla spinta generica più voluminosa (min 2), senza scendere sotto il minimo del gruppo
      const spinta = cerca(/^spinta_/, (pr) => !pr.ruolo && pr.serie > 2 && restaSopra(pr, 1), (a, b) => a > b)
      if (spinta) { cambia(spinta, -1); continue }
      // 2) una serie in più alla tirata più corta (max 5, se c'è tempo)
      const tirata = cerca(/^tirata_/, (pr, si) => (!pr.ruolo || pr.ruolo === 'potenziamento') && pr.serie < 5 && (volumeSlot.get('dorso') ?? 0) + 1 <= vMax && durata(si) + (pr.recuperoSec + 40) / 60 <= durataMin, (a, b) => a < b)
      if (tirata) { cambia(tirata, 1); continue }
      // 3) potenziamento di spinta (una serie in meno, poi via)
      const pot = cerca(/^spinta_/, (pr) => pr.ruolo === 'potenziamento', (a, b) => a > b)
      if (pot) { cambia(pot, sedute[pot.si].esercizi[pot.k].serie > 2 ? -1 : -sedute[pot.si].esercizi[pot.k].serie); continue }
      // 4) una spinta per spalle o tricipiti diventa un esercizio dello stesso gruppo senza spinta (es. Y-T-W), stesse serie
      const sp = cerca(/^spinta_/, (pr) => !pr.ruolo && es(pr)!.gruppo !== 'petto', (a, b) => a > b)
      const sost = sp && (poolGruppo.get(es(sedute[sp.si].esercizi[sp.k])!.gruppo) ?? [])
        .find((e) => !/^spinta_/.test(e.pattern) && !sedute[sp.si].esercizi.some((x) => x.esercizioId === e.id))
      if (sp && sost) { sedute[sp.si].esercizi[sp.k] = sostituisci(sedute[sp.si].esercizi[sp.k], sost); continue }
      // 5) una spinta generica diventa una tirata (stesse serie), prima senza scendere sotto il minimo del gruppo
      if (versoTirata(cerca(/^spinta_/, (pr, si) => !pr.ruolo && almeno3(si) && restaSopra(pr, pr.serie), (a, b) => a < b))) continue
      break
    }
    // non si scende sotto il minimo di petto e spalle: se le tirate restano meno, lo si dice
    if (somma(/^spinta_/) > somma(/^tirata_/)) {
      avviso(`Le spinte (${fmtSerie(somma(/^spinta_/))} serie a settimana) restano più delle tirate (${fmtSerie(somma(/^tirata_/))}): con la dotazione e il tempo indicati non ci sono abbastanza tirate. Una sbarra o gli anelli (o più tempo per seduta) permettono di bilanciarle, a protezione delle spalle.`)
    }
  }

  // --- controlli finali: volume e durata ---
  const sotto = MAGGIORI.filter((g) => target.has(g) && (volumeSlot.get(g) ?? 0) < minimoTotale(g))
  // il blocco skill è la causa solo se ha tolto serie a quel gruppo; altrimenti mancano esercizi adatti
  const perSkill = sotto.filter((g) => tagliatiTempo.has(g) && !tagliatiEquilibrio.has(g))
  if (perSkill.length) {
    avviso(`Volume sotto il minimo consigliato per ${perSkill.map((g) => `${g} (${fmtSerie(volumeSlot.get(g) ?? 0)} serie a settimana su ${minimoTotale(g)})`).join(', ')}: il blocco skill occupa parte di ogni seduta. Se vuoi più volume, allunga le sedute o aggiungi un giorno.`)
  }
  const perEquilibrio = sotto.filter((g) => tagliatiEquilibrio.has(g))
  if (perEquilibrio.length) {
    avviso(`Volume sotto il minimo consigliato per ${perEquilibrio.map((g) => `${g} (${fmtSerie(volumeSlot.get(g) ?? 0)} serie a settimana su ${minimoTotale(g)})`).join(', ')}: ho ridotto le spinte per tenerle al massimo pari alle tirate, a protezione delle spalle. Con più tirate (una sbarra o gli anelli) puoi aumentarle.`)
  }
  const perDurata = sotto.filter((g) => !perSkill.includes(g) && !perEquilibrio.includes(g) && tagliatiDurata.has(g))
  if (perDurata.length) {
    avviso(`Volume sotto il minimo consigliato per ${perDurata.map((g) => `${g} (${fmtSerie(volumeSlot.get(g) ?? 0)} serie a settimana su ${minimoTotale(g)})`).join(', ')}: sedute da ${durataMin} minuti non bastano per questo volume, nemmeno senza il blocco skill. Allunga le sedute o aggiungi un giorno.`)
  }
  for (const g of sotto.filter((x) => !perSkill.includes(x) && !perEquilibrio.includes(x) && !perDurata.includes(x))) {
    avviso(`Volume per ${g} sotto il minimo consigliato (${fmtSerie(volumeSlot.get(g) ?? 0)} serie a settimana su ${minimoTotale(g)}): pochi esercizi disponibili con la tua attrezzatura.`)
  }
  const durate = sedute.map((sd) => Math.round(sd.esercizi.reduce((a, pr) => a + (pr.serie * (pr.recuperoSec + 40)) / 60, 0) + (sd.cardio?.minuti ?? 0)))
  const maxDurata = Math.max(0, ...durate)
  if (maxDurata > durataMin * 1.2) {
    avviso(`Le sedute più lunghe richiedono circa ${maxDurata} min contro i ${durataMin} min indicati: ho dato priorità al volume minimo efficace. Se puoi, aggiungi un giorno di allenamento o allunga la seduta.`)
  }

  return {
    id: nuovoId(s),
    creatoIl: new Date().toISOString(),
    profilo: { ...p },
    split,
    settimane: 5,
    sedute,
    spiegazioni: [
      ...spiegazioni(p, liv, split, giorni, vMin, vMax),
      ...attive.map(spiegazioneSkill),
      // con 2–3 giorni le sedute possono capitare in giorni consecutivi: i tendini vogliono 48 h tra le tenute a braccia tese
      ...(giorni <= 3 && attive.some((a) => BRACCIA_TESE.has(a.skill.id))
        ? [{ testo: 'Lascia almeno un giorno di riposo tra le sedute: le skill a braccia tese stressano i tendini.', fonte: F.cali }] : []),
    ],
    avvisi,
    attivo: true,
  }
}

/** "Leva frontale (front lever)": nome italiano, con l'inglese tra parentesi quando è diverso. */
function nomeSkill(skill: Skill): string {
  return skill.nome.toLowerCase() === skill.nomeEn.toLowerCase() ? skill.nome : `${skill.nome} (${skill.nomeEn.toLowerCase()})`
}

function spiegazioneSkill({ skill, passo }: { skill: Skill; passo: number }): { testo: string; fonte: string } {
  if (passo < 0) {
    const primo = skill.passi[0]
    const nome = perId.get(primo.esercizioId)?.nome ?? primo.esercizioId
    const soglia = primo.obiettivo.tipo === 'secondi' ? 'tenerlo per 5 secondi' : 'farne 1 ripetizione pulita'
    return { testo: `${nomeSkill(skill)}: lavori sulle propedeutiche per costruire la base del primo passo (${nome}). Quando riesci a ${soglia}, rifai il test nel profilo e rigenera la scheda.`, fonte: F.cali }
  }
  const ps = skill.passi[passo]
  const nome = perId.get(ps.esercizioId)?.nome ?? ps.esercizioId
  const u = ps.obiettivo.tipo === 'secondi' ? ' s' : ' ripetizioni'
  const gamba = SKILL_PER_GAMBA.has(skill.id) ? ' per gamba' : ''
  const ultimo = passo === skill.passi.length - 1
  return {
    testo: `${nomeSkill(skill)}: lavori su ${nome}, obiettivo ${ps.obiettivo.max}${u}${gamba} in ogni serie. ${ultimo ? 'È l’ultimo passo della scala: consolida e allunga le tenute.' : 'Quando lo raggiungi per due sedute di fila, a fine allenamento l’app ti propone il passo successivo; se per due sedute resti sotto il minimo, ti propone di tornare a quello prima.'} Il blocco skill apre la seduta, a mente fresca.`,
    fonte: F.cali,
  }
}

function spiegazioni(p: Profilo, liv: Livello, split: string, giorni: number, vMin: number, vMax: number): { testo: string; fonte: string }[] {
  const out: { testo: string; fonte: string }[] = []
  out.push({
    testo: `Divisione ${split} su ${giorni} giorni: ${giorni >= 3 ? 'ogni gruppo muscolare principale viene allenato almeno due volte a settimana, frequenza associata a maggiori guadagni rispetto a una sola volta.' : 'con due giorni il corpo intero ad ogni seduta garantisce due stimoli a settimana per ogni muscolo.'}`,
    fonte: F.frequenza,
  })
  out.push({
    testo: `Volume: per un livello ${liv} puntiamo a ${vMin}–${vMax} serie allenanti a settimana per i gruppi principali${p.obiettivo === 'dimagrimento' ? ', nella parte bassa dell\'intervallo (circa l\'80%) per favorire il recupero in deficit calorico' : ''}. Più serie danno più ipertrofia fino a un limite oltre il quale il recupero peggiora.`,
    fonte: F.volume,
  })
  const schema: Record<Obiettivo, string> = {
    forza: 'Forza: esercizi multiarticolari da 3–6 ripetizioni, 1–2 ripetizioni in riserva (RIR) e recuperi lunghi di 3–5 minuti per esprimere il massimo carico.',
    massa: 'Ipertrofia: multiarticolari 6–10 ripetizioni con recuperi di 2–3 minuti, isolamenti 10–15 con 60–90 secondi, chiudendo ogni serie a 1–3 ripetizioni dal cedimento.',
    ricomposizione: 'Ricomposizione: stesso schema dell\'ipertrofia (multiarticolari 6–10, isolamenti 10–15, RIR 1–3), con calorie di mantenimento.',
    dimagrimento: 'Dimagrimento: l\'allenamento con i pesi resta quello dell\'ipertrofia per conservare la massa magra, con recuperi un po\' più brevi e superserie opzionali.',
  }
  out.push({ testo: schema[p.obiettivo], fonte: F.acsm })
  out.push({
    testo: 'Progressione a doppia progressione: quando completi il numero massimo di ripetizioni su tutte le serie al RIR indicato, aumenti il carico (+2,5 kg o circa +5%). Il mesociclo dura 5 settimane: la quinta è di scarico con metà delle serie.',
    fonte: F.acsm,
  })
  out.push({
    testo: 'Ogni seduta inizia con 5–10 minuti di riscaldamento generale e serie di avvicinamento; gli esercizi multiarticolari vengono prima degli isolamenti, quando sei più fresco.',
    fonte: F.nsca,
  })
  const gkg: Record<Obiettivo, number> = { massa: 2.0, dimagrimento: 2.2, ricomposizione: 2.0, forza: 1.8 }
  const grammi = Math.round((Number(p.pesoKg) || 0) * gkg[p.obiettivo])
  out.push({
    testo: `Proteine: circa ${String(gkg[p.obiettivo]).replace('.', ',')} g per kg di peso corporeo al giorno${grammi > 0 ? ` (≈ ${grammi} g)` : ''}, distribuite su 3–5 pasti.`,
    fonte: F.issn,
  })
  if (p.obiettivo === 'dimagrimento') {
    out.push({
      testo: 'Cardio: 20 minuti in coda ad ogni seduta (zona 2 o intervalli) e un obiettivo di 8–10k passi giornalieri, per aumentare il dispendio senza compromettere il recupero.',
      fonte: F.oms,
    })
  } else {
    out.push({ testo: 'Oltre ai pesi, cerca di accumulare 150–300 minuti a settimana di attività aerobica moderata e di muoverti ogni giorno.', fonte: F.oms })
  }
  return out
}

// ---------------------------------------------------------------------------
// Alternative per sostituire un esercizio
// ---------------------------------------------------------------------------

export function alternative(e: Esercizio, p: Profilo, es: Esercizio[]): Esercizio[] {
  const primario = e.primari[0]
  const mob = e.gruppo === 'mobilita'
  const comp = isComposto(e)
  return es
    .filter((c) => c.id !== e.id)
    .filter((c) => (primario ? c.primari[0] === primario : c.gruppo === e.gruppo))
    .filter((c) => (mob ? idoneoMobilita(c, p) : idoneoPrincipale(c, p)))
    .map((c) => ({
      c,
      k: (isComposto(c) === comp ? 0 : 100) + (c.pattern === e.pattern ? 0 : 10) - (CLASSICI.has(c.nomeEn) ? 3 : 0) - (c.immagini.length >= 2 ? 2 : 0),
    }))
    .sort((a, b) => a.k - b.k || a.c.nome.localeCompare(b.c.nome, 'it'))
    .slice(0, 8)
    .map((x) => x.c)
}

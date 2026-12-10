import type { Attrezzo, Dotazione, Esercizio, Gruppo, Livello, Obiettivo, Pattern, Profilo, Zona } from '../types'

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
  if (!attrezzoConsentito(e.attrezzo, p) || !livelloOk(e, p) || zonaInfortunata(e, p) || conPartner(e)) return false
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
const PESI_LIBERI = new Set<Attrezzo>(['bilanciere', 'manubri', 'kettlebell', 'corpo_libero', 'bilanciere_ez'])
/** Attrezzi con sovraccarico misurabile: solo questi possono essere l'esercizio "principale" a 3–6 ripetizioni in forza. */
const CARICO_ESTERNO = new Set<Attrezzo>(['bilanciere', 'manubri', 'kettlebell', 'bilanciere_ez'])
const rangoAttrezzo = (a: Attrezzo) => (a === 'bilanciere' ? 0 : PESI_LIBERI.has(a) ? 1 : 2)

const PUNTEGGIO_ATTREZZO: Partial<Record<Attrezzo, number>> = {
  bilanciere: 2, manubri: 2, cavi: 2, macchine: 2, corpo_libero: 2, bilanciere_ez: 1.5,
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
      if (e.attrezzo === 'corpo_libero') note.push('A corpo libero: scegli la variante (più facile o più difficile) che ti porta vicino al cedimento tecnico nel range indicato.')
      if (e.attrezzo === 'corpo_libero' && e.pattern === 'tirata_verticale') note.push('Se non riesci ancora, usa un elastico di assistenza o esegui solo la discesa lenta (negative).')
      break
    default: // isolamento
      if (ob === 'forza') r = { ripMin: 8, ripMax: 12, rir: 2, recuperoSec: 90 }
      else r = { ripMin: 10, ripMax: 15, rir: liv === 'principiante' ? 2 : 1, recuperoSec: dim ? 60 : 75 }
      if (dim) note.push('Opzionale: in superserie con l\'esercizio successivo per risparmiare tempo.')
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
// Generatore
// ---------------------------------------------------------------------------

interface Voce { gruppo: Gruppo; serie: number; scelti: Esercizio[]; occorrenza: number }

export function generaPiano(p: Profilo, es: Esercizio[], seed?: number): Piano {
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
  const pavimento = (g: Gruppo) => (MAGGIORI.includes(g) ? vMin : 2)

  const { split, sedute: modello } = sceltaSplit(giorni)
  const target = new Map<Gruppo, number>()
  for (const g of [...MAGGIORI, ...MINORI]) {
    if ((poolGruppo.get(g) ?? []).length === 0) {
      avviso(`Nessun esercizio adatto per ${g} con la tua attrezzatura${infortuni.length ? ' e gli infortuni indicati' : ''}: questo gruppo verrà allenato solo indirettamente.`)
      continue
    }
    target.set(g, MAGGIORI.includes(g) ? targetMaggiori : targetMinori)
  }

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
    const ordine = alloc.map((m, i) => ({ i, d: durataStimata(m) })).filter((x) => x.d > durataMin).sort((a, b) => b.d - a.d)
    let ridotto = false
    for (const { i } of ordine) {
      const cand = [...alloc[i].keys()].filter((g) => (target.get(g) ?? 0) > pavimento(g))
      if (cand.length === 0) continue
      cand.sort((a, b) => {
        const d = ((target.get(b) ?? 0) - pavimento(b)) - ((target.get(a) ?? 0) - pavimento(a))
        return d !== 0 ? d : Number(MAGGIORI.includes(a)) - Number(MAGGIORI.includes(b))
      })
      target.set(cand[0], (target.get(cand[0]) ?? 0) - 1)
      ridotto = true
      break
    }
    if (!ridotto) break
    alloc = distribuisci()
  }

  // --- selezione esercizi ---
  const usatiSettimana = new Map<string, number>()
  const caricabile = dotazioneEffettiva(p).some((d) => d === 'palestra' || d === 'manubri' || d === 'kettlebell')
  const occorrenze = new Map<Gruppo, number>()
  const punteggio = (e: Esercizio) => {
    let sc = 0
    if (CLASSICI.has(e.nomeEn)) sc += 4
    sc += e.immagini.length >= 2 ? 2 : -3
    // con attrezzi caricabili si preferiscono esercizi con sovraccarico; il corpo libero resta per i classici (trazioni, dip)
    sc += caricabile && e.attrezzo === 'corpo_libero' ? 0 : PUNTEGGIO_ATTREZZO[e.attrezzo] ?? 0
    if (p.obiettivo === 'forza' && e.attrezzo === 'bilanciere' && isComposto(e)) sc += 1.5
    if (p.obiettivo === 'forza' && STACCHI_FORZA.test(e.nomeEn)) sc += 3
    if (caricabile && e.attrezzo === 'corpo_libero' && ARTI_INFERIORI.has(e.gruppo)) sc -= 4
    if (SCONSIGLIATI.has(e.nomeEn)) sc -= 6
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
    const firme = new Set<string>()
    const prendi = (e: Esercizio) => { presi.add(e.id); if (isComposto(e)) firme.add(chiave(e)) }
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
    for (const x of elenco) volumeSlot.set(x.gruppo, (volumeSlot.get(x.gruppo) ?? 0) + x.serie)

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
        const risc = 'Prima: 5–10 minuti di riscaldamento generale e 2–3 serie di avvicinamento con carico crescente.'
        pr.nota = pr.nota ? `${risc} ${pr.nota}` : risc
      }
      return pr
    })

    const sed: SedutaTpl = { nome: m.nome, focus: [...m.focus], esercizi }
    if (p.obiettivo === 'dimagrimento') {
      const opzioni = CARDIO.filter((c) => (!c.palestra || dotazioneEffettiva(p).includes('palestra')) && !c.evita.some((z) => infortuni.includes(z)))
      const c = opzioni[(si + Math.floor(rng() * opzioni.length)) % opzioni.length]
      sed.cardio = { tipo: c.tipo, minuti: 20, intensita: c.intensita }
    }
    return sed
  })

  // --- controlli finali: volume e durata ---
  for (const g of MAGGIORI) {
    const v = volumeSlot.get(g) ?? 0
    if (target.has(g) && v < vMin) avviso(`Volume per ${g} sotto il minimo consigliato (${v} serie a settimana su ${vMin}): pochi esercizi disponibili con la tua attrezzatura.`)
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
    spiegazioni: spiegazioni(p, liv, split, giorni, vMin, vMax),
    avvisi,
    attivo: true,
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

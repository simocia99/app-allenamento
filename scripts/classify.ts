import type { Attrezzo, Gruppo, Livello, Pattern, Zona } from '../src/types'

export interface SourceExercise {
  id: string
  name: string
  force: string | null
  level: string
  mechanic: string | null
  equipment: string | null
  primaryMuscles: string[]
  secondaryMuscles: string[]
  instructions: string[]
  category: string
  images: string[]
}

export interface Classification {
  gruppo: Gruppo
  pattern: Pattern
  zone: Zona[]
  attrezzo: Attrezzo
  livello: Livello
  multiarticolare: boolean
}

const GRUPPO: Record<string, Gruppo> = {
  chest: 'petto', lats: 'dorso', 'middle back': 'dorso', traps: 'dorso', shoulders: 'spalle',
  biceps: 'bicipiti', triceps: 'tricipiti', forearms: 'avambracci', abdominals: 'addome',
  'lower back': 'lombari', glutes: 'glutei', quadriceps: 'quadricipiti', hamstrings: 'femorali',
  calves: 'polpacci', adductors: 'adduttori', abductors: 'abduttori', neck: 'collo',
}

const ATTREZZO: Record<string, Attrezzo> = {
  barbell: 'bilanciere', dumbbell: 'manubri', cable: 'cavi', machine: 'macchine',
  kettlebells: 'kettlebell', bands: 'elastici', 'body only': 'corpo_libero',
  'medicine ball': 'palla_medica', 'exercise ball': 'fitball', 'foam roll': 'foam_roller',
  'e-z curl bar': 'bilanciere_ez',
}

const LIVELLO: Record<string, Livello> = {
  beginner: 'principiante', intermediate: 'intermedio', expert: 'avanzato',
}

const ZONE_PATTERN: Record<Pattern, Zona[]> = {
  squat: ['ginocchio', 'anca'],
  affondo: ['ginocchio', 'anca'],
  hinge: ['schiena_bassa', 'anca'],
  spinta_verticale: ['spalla'],
  spinta_orizzontale: ['spalla', 'gomito'],
  tirata_verticale: ['spalla', 'gomito'],
  tirata_orizzontale: ['spalla', 'gomito'],
  olimpico: ['schiena_bassa', 'spalla', 'polso', 'ginocchio'],
  pliometria: ['ginocchio', 'caviglia'],
  core: [],
  isolamento: [],
  trasporto: [],
  cardio: [],
  mobilita: [],
}

const ZONE_MUSCLE: Record<string, Zona[]> = {
  forearms: ['polso'], neck: ['collo'], calves: ['caviglia'], triceps: ['gomito'], biceps: ['gomito'],
  shoulders: ['spalla'], 'lower back': ['schiena_bassa'], chest: ['spalla'], glutes: ['anca'],
  quadriceps: ['ginocchio'], hamstrings: ['ginocchio', 'anca'], adductors: ['anca'], abductors: ['anca'],
  abdominals: ['schiena_bassa'], traps: ['collo', 'spalla'], lats: ['spalla'], 'middle back': ['spalla'],
}

const OVERHEAD_NAME = /overhead|behind the head|skull ?crusher|french|standing (one-arm )?dumbbell triceps extension|seated triceps press|(decline|incline) (dumbbell|ez bar|barbell) triceps extension|lying (dumbbell )?triceps? (press|extension)/
const OVERHEAD_INSTR = /overhead|above (your|the) head|over (your|the) head|behind (your|the) head/

/** Ordered keyword rules (first match wins), applied case-insensitively to the name. */
const RULES: Array<[RegExp, Pattern]> = [
  [/\b(clean|snatch|jerk)\b/, 'olimpico'],
  [/\bpush press\b/, 'spinta_verticale'],
  [/\b(calf|calves)\b/, 'isolamento'],
  [/\b(jump|jumps|hop|hops|bound|bounding|plyo|box jump|depth|burpee)\b/, 'pliometria'],
  [/\b(farmer|carry|yoke)\b|\bwalk\b/, 'trasporto'],
  [/hip thrust|glute bridge|\bbridge\b|good ?morning|deadlift|stiff[- ]leg|\bswing\b|hyperextension|back extension|pull ?through/, 'hinge'],
  [/\b(lunge|lunges)\b|split squat|step[- ]?up|\bstep-up\b/, 'affondo'],
  [/squat|leg press|\bhack\b/, 'squat'],
  [/(reverse|rear).*(fly|flyes|flies)/, 'isolamento'],
  [/pull-?ups?\b|pullups?\b|chin-?ups?\b|chinups?\b|(?<!to )\bchins?\b(?!\/)|pulldown|pull-down|pull down/, 'tirata_verticale'],
  [/\brow\b|\brows\b|rowing|face pull|\bt-bar\b|inverted/, 'tirata_orizzontale'],
  [/overhead.*press|press.*overhead|military|shoulder press|arnold|\bpress\b.*\bbehind\b|handstand|\bpike\b/, 'spinta_verticale'],
  [/bench|push-?ups?\b|pushups?\b|\bdips?\b|\bfly\b|\bflyes?\b|\bflies\b|chest press|crossover|\bpec\b/, 'spinta_orizzontale'],
]

export function classify(src: SourceExercise): Classification {
  const name = src.name.toLowerCase()
  const first = src.primaryMuscles[0]
  const cat = src.category
  const equip = src.equipment ?? ''

  let gruppo: Gruppo = GRUPPO[first] ?? 'addome'
  if (cat === 'cardio') gruppo = 'cardio'
  else if (cat === 'stretching') gruppo = 'mobilita'

  let pattern: Pattern
  if (cat === 'cardio') pattern = 'cardio'
  else if (cat === 'stretching' || equip === 'foam roll') pattern = 'mobilita'
  else if (cat === 'plyometrics') pattern = 'pliometria'
  else if (cat === 'olympic weightlifting' && /clean|snatch|jerk/.test(name)) pattern = 'olimpico'
  else {
    pattern = 'isolamento'
    let matched = false
    if (first === 'abdominals' && /bridge/.test(name)) {
      pattern = 'core'
      matched = true
    }
    for (const [re, p] of matched ? [] : RULES) {
      if (re.test(name) && (p !== 'spinta_orizzontale' || ['chest', 'triceps', 'shoulders'].includes(first))) {
        pattern = p
        matched = true
        break
      }
    }
    if (!matched) {
      if (first === 'abdominals') pattern = 'core'
      else if (cat === 'strongman' && /carry|walk|farmer|yoke|stone/.test(name)) pattern = 'trasporto'
      else if (/\bpress\b/.test(name) && first === 'shoulders') pattern = 'spinta_verticale'
      else if (/\bpress\b/.test(name) && first === 'chest') pattern = 'spinta_orizzontale'
      else if (/\bpress\b/.test(name) && first === 'triceps') pattern = 'isolamento'
    }
  }

  const zone = new Set<Zona>(ZONE_PATTERN[pattern])
  for (const m of src.primaryMuscles) for (const z of ZONE_MUSCLE[m] ?? []) zone.add(z)
  // Triceps extensions with the arm overhead / behind the head put the shoulder in full flexion: load 'spalla' too.
  if (first === 'triceps' && (OVERHEAD_NAME.test(name) || OVERHEAD_INSTR.test(src.instructions.join(' ').toLowerCase()))) zone.add('spalla')

  return {
    gruppo,
    pattern,
    zone: [...zone],
    attrezzo: ATTREZZO[equip] ?? 'altro',
    livello: LIVELLO[src.level] ?? 'principiante',
    multiarticolare: src.mechanic === 'compound',
  }
}

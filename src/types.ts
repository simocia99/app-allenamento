export type Gruppo = 'petto' | 'dorso' | 'spalle' | 'bicipiti' | 'tricipiti' | 'avambracci' | 'addome' | 'lombari' | 'glutei' | 'quadricipiti' | 'femorali' | 'polpacci' | 'adduttori' | 'abduttori' | 'collo' | 'cardio' | 'mobilita'
export type Pattern = 'spinta_orizzontale' | 'spinta_verticale' | 'tirata_orizzontale' | 'tirata_verticale' | 'squat' | 'hinge' | 'affondo' | 'core' | 'isolamento' | 'pliometria' | 'olimpico' | 'trasporto' | 'cardio' | 'mobilita'
export type Zona = 'spalla' | 'gomito' | 'polso' | 'schiena_bassa' | 'anca' | 'ginocchio' | 'caviglia' | 'collo'
export type Attrezzo = 'bilanciere' | 'manubri' | 'cavi' | 'macchine' | 'kettlebell' | 'elastici' | 'corpo_libero' | 'palla_medica' | 'fitball' | 'foam_roller' | 'bilanciere_ez' | 'altro'
export type Livello = 'principiante' | 'intermedio' | 'avanzato'

/** primari/secondari = id muscolo free-exercise-db, es. 'lats' */
export interface Esercizio {
  id: string
  nome: string
  nomeEn: string
  istruzioni: string[]
  gruppo: Gruppo
  primari: string[]
  secondari: string[]
  attrezzo: Attrezzo
  livello: Livello
  multiarticolare: boolean
  categoria: string
  pattern: Pattern
  zone: Zona[]
  immagini: string[]
}

export type Obiettivo = 'massa' | 'dimagrimento' | 'ricomposizione' | 'forza'
export type Dotazione = 'palestra' | 'manubri' | 'corpo_libero' | 'elastici' | 'kettlebell'
export type Attivita = 'sedentario' | 'leggero' | 'moderato' | 'attivo' | 'molto_attivo'

export interface Profilo {
  /** Nome per il saluto in Home (facoltativo). */
  nome?: string
  sesso: 'M' | 'F'
  eta: number
  altezzaCm: number
  pesoKg: number
  obiettivo: Obiettivo
  esperienza: Livello
  giorni: 2 | 3 | 4 | 5 | 6
  durataMin: number
  dotazione: Dotazione[]
  infortuni: Zona[]
  attivita: Attivita
}

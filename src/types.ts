export type Gruppo = 'petto' | 'dorso' | 'spalle' | 'bicipiti' | 'tricipiti' | 'avambracci' | 'addome' | 'lombari' | 'glutei' | 'quadricipiti' | 'femorali' | 'polpacci' | 'adduttori' | 'abduttori' | 'collo' | 'cardio' | 'mobilita'
export type Pattern = 'spinta_orizzontale' | 'spinta_verticale' | 'tirata_orizzontale' | 'tirata_verticale' | 'squat' | 'hinge' | 'affondo' | 'core' | 'isolamento' | 'pliometria' | 'olimpico' | 'trasporto' | 'cardio' | 'mobilita'
export type Zona = 'spalla' | 'gomito' | 'polso' | 'schiena_bassa' | 'anca' | 'ginocchio' | 'caviglia' | 'collo'
export type Attrezzo = 'bilanciere' | 'manubri' | 'cavi' | 'macchine' | 'kettlebell' | 'elastici' | 'corpo_libero' | 'palla_medica' | 'fitball' | 'foam_roller' | 'bilanciere_ez' | 'altro'
  | 'sbarra' | 'parallele' | 'paralleline' | 'anelli'
export type Livello = 'principiante' | 'intermedio' | 'avanzato'
export type SkillId = 'planche' | 'front_lever' | 'back_lever' | 'verticale' | 'l_sit' | 'muscle_up' | 'bandiera' | 'pistol_squat'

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
  /** Tenuta statica: la prescrizione è in secondi (prevale sulle euristiche di `inSecondi`). */
  isometrico?: boolean
  /** Id della figura disegnata (src/data/pose.ts) per gli esercizi senza foto. */
  posa?: string
  /** Altri attrezzi con cui si può eseguire, oltre a `attrezzo` (es. tuck front lever: sbarra, alternativa anelli). */
  attrezziAlternativi?: Attrezzo[]
  /** Esercizio di calisthenics (nuovo o riusato dal catalogo). */
  calisthenics?: boolean
  /** Errori comuni di esecuzione. */
  errori?: string[]
  /** Indicazioni di sicurezza. */
  sicurezza?: string[]
}

export type Obiettivo = 'massa' | 'dimagrimento' | 'ricomposizione' | 'forza'
export type Dotazione = 'palestra' | 'manubri' | 'corpo_libero' | 'elastici' | 'kettlebell' | 'sbarra' | 'parallele' | 'paralleline' | 'anelli'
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
  /** Skill di calisthenics da imparare (al massimo 2). */
  skill?: SkillId[]
}

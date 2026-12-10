import type { Attrezzo, Gruppo, Livello } from '../types'

export const GRUPPI: [Gruppo, string][] = [
  ['petto', 'Petto'], ['dorso', 'Dorso'], ['spalle', 'Spalle'], ['bicipiti', 'Bicipiti'], ['tricipiti', 'Tricipiti'],
  ['avambracci', 'Avambracci'], ['addome', 'Addome e core'], ['lombari', 'Lombari'], ['glutei', 'Glutei'],
  ['quadricipiti', 'Quadricipiti'], ['femorali', 'Femorali'], ['polpacci', 'Polpacci'], ['adduttori', 'Adduttori'],
  ['abduttori', 'Abduttori'], ['collo', 'Collo'], ['cardio', 'Cardio'], ['mobilita', 'Mobilità'],
]
export const NOME_GRUPPO = Object.fromEntries(GRUPPI) as Record<Gruppo, string>

export const ATTREZZI: [Attrezzo, string][] = [
  ['bilanciere', 'Bilanciere'], ['bilanciere_ez', 'Bilanciere EZ'], ['manubri', 'Manubri'], ['kettlebell', 'Kettlebell'],
  ['cavi', 'Cavi'], ['macchine', 'Macchine'], ['elastici', 'Elastici'], ['corpo_libero', 'Corpo libero'],
  ['sbarra', 'Sbarra'], ['parallele', 'Parallele'], ['paralleline', 'Paralleline'], ['anelli', 'Anelli'],
  ['palla_medica', 'Palla medica'], ['fitball', 'Fitball'], ['foam_roller', 'Foam roller'], ['altro', 'Altro'],
]
export const NOME_ATTREZZO = Object.fromEntries(ATTREZZI) as Record<Attrezzo, string>

export const LIVELLI: [Livello, string][] = [['principiante', 'Principiante'], ['intermedio', 'Intermedio'], ['avanzato', 'Avanzato']]
export const NOME_LIVELLO = Object.fromEntries(LIVELLI) as Record<Livello, string>

export const CATEGORIE: [string, string][] = [
  ['strength', 'Forza / ipertrofia'], ['powerlifting', 'Powerlifting'], ['olympic weightlifting', 'Sollevamento olimpico'],
  ['strongman', 'Strongman'], ['plyometrics', 'Pliometria'], ['cardio', 'Cardio'], ['stretching', 'Allungamento'],
  ['skill', 'Skill e propedeutiche'],
]
export const NOME_CATEGORIA: Record<string, string> = Object.fromEntries(CATEGORIE)

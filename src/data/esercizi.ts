import dati from './exercises.it.json'
import type { Esercizio } from '../types'
import { ESERCIZI_CALI, INTEGRAZIONI, RIMAPPA_ATTREZZO } from './calisthenics'

/** Applica agli esercizi originali il nuovo attrezzo di calisthenics (sbarra, parallele, anelli) e le integrazioni. */
function integra(e: Esercizio): Esercizio {
  const attrezzo = RIMAPPA_ATTREZZO[e.id]
  const extra = INTEGRAZIONI[e.id]
  if (!attrezzo && !extra) return e
  return { ...e, ...(attrezzo ? { attrezzo, calisthenics: true } : {}), ...extra }
}

/** Catalogo esercizi (importato una sola volta, condiviso da tutte le pagine): originali + calisthenics. */
export const ESERCIZI: Esercizio[] = [...(dati as Esercizio[]).map(integra), ...ESERCIZI_CALI]

export const perId: Map<string, Esercizio> = new Map(ESERCIZI.map((e) => [e.id, e]))

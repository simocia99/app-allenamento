import dati from './exercises.it.json'
import type { Esercizio } from '../types'

/** Catalogo esercizi (importato una sola volta, condiviso da tutte le pagine). */
export const ESERCIZI: Esercizio[] = dati as Esercizio[]

export const perId: Map<string, Esercizio> = new Map(ESERCIZI.map((e) => [e.id, e]))

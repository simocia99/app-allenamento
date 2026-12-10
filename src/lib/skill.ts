import { SKILL, type Skill } from '../data/calisthenics'
import { perId } from '../data/esercizi'
import { attrezzoConsentito } from './generatore'
import { db } from './db'
import type { Attrezzo, Dotazione, Profilo, SkillId, Zona } from '../types'

/** Indice del passo corrente per skill; -1 = si parte dalle propedeutiche. Una skill assente non è stata ancora testata. */
export type LivelliSkill = Partial<Record<SkillId, number>>

export const CHIAVE_LIVELLI_SKILL = 'livelliSkill'
export const MAX_SKILL = 2
export const ID_SKILL = Object.keys(SKILL) as SkillId[]

const ETICHETTA_ATTREZZO: Partial<Record<Attrezzo, string>> = { sbarra: 'una sbarra', anelli: 'gli anelli', parallele: 'le parallele', paralleline: 'le paralleline' }
const ETICHETTA_ZONA: Record<Zona, string> = { spalla: 'alla spalla', gomito: 'al gomito', polso: 'al polso', schiena_bassa: 'alla schiena bassa', anca: 'all’anca', ginocchio: 'al ginocchio', caviglia: 'alla caviglia', collo: 'al collo' }

/** Pavimento e "altro" ci sono sempre; il resto segue la dotazione (la palestra ha sbarra e parallele, non anelli). */
const haAttrezzo = (a: Attrezzo, p: Profilo) => a === 'corpo_libero' || a === 'altro' || attrezzoConsentito(a, p)

function motivoAttrezzi(s: Skill): string {
  const gruppi = s.attrezzi.map((g) => g.map((a) => ETICHETTA_ATTREZZO[a] ?? a).join(' e '))
  return `Serve ${gruppi.join(' o ')}`
}

export function skillDisponibili(p: Profilo): { skill: Skill; motivo?: string }[] {
  const infortuni = p.infortuni ?? []
  return ID_SKILL.map((id) => {
    const skill = SKILL[id]
    if (skill.attrezzi.length > 0 && !skill.attrezzi.some((g) => g.every((a) => haAttrezzo(a, p)))) return { skill, motivo: motivoAttrezzi(skill) }
    const zona = skill.zone.find((z) => infortuni.includes(z))
    if (zona) return { skill, motivo: `Sconsigliata con problemi ${ETICHETTA_ZONA[zona]}` }
    return { skill }
  })
}

/** Nome del passo corrente (o "Propedeutiche" per -1); undefined se la skill non è stata testata. */
export function passoCorrente(id: SkillId, livello: number | undefined): string | undefined {
  if (livello === undefined) return undefined
  if (livello < 0) return 'Propedeutiche'
  const passo = SKILL[id]?.passi[livello]
  return passo ? perId.get(passo.esercizioId)?.nome ?? passo.esercizioId : undefined
}

const passoValido = (id: SkillId, n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= -1 && n < SKILL[id].passi.length

const intero = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= -1

/** Forma valida: oggetto con soli interi ≥ -1 (gli id e i limiti si correggono in `pulisciLivelli`). */
export function strutturaLivelliValida(v: unknown): v is Record<string, number> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every(intero)
}

/** Scarta le voci con id sconosciuto o valore malformato; un passo oltre la scala diventa l'ultimo passo valido. */
export function pulisciLivelli(v: unknown): LivelliSkill {
  const out: LivelliSkill = {}
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  for (const [k, n] of Object.entries(v)) {
    if (!ID_SKILL.includes(k as SkillId) || !intero(n)) continue
    out[k as SkillId] = Math.min(n, SKILL[k as SkillId].passi.length - 1)
  }
  return out
}

export async function leggiLivelliSkill(): Promise<LivelliSkill> {
  return pulisciLivelli((await db.impostazioni.get(CHIAVE_LIVELLI_SKILL))?.valore)
}

const ATTREZZI_CALI: Dotazione[] = ['sbarra', 'parallele', 'paralleline', 'anelli', 'palestra']
/** true se la dotazione include almeno un attrezzo da calisthenics (la palestra ha sbarra e parallele). */
export const haAttrezziCali = (dotazione: Dotazione[] | undefined): boolean => (dotazione ?? []).some((d) => ATTREZZI_CALI.includes(d))

export async function salvaLivelloSkill(id: SkillId, passo: number): Promise<void> {
  if (!ID_SKILL.includes(id) || !passoValido(id, passo)) throw new Error('Passo non valido')
  await db.transaction('rw', db.impostazioni, async () => {
    const attuali = await leggiLivelliSkill()
    await db.impostazioni.put({ chiave: CHIAVE_LIVELLI_SKILL, valore: { ...attuali, [id]: passo } })
  })
}

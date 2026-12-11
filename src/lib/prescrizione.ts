import type { Prescrizione } from './generatore'
import { perId } from '../data/esercizi'
import { SKILL } from '../data/calisthenics'

export function formatPrescrizione(p: Prescrizione, unitaSecondi: boolean): string {
  const u = unitaSecondi ? ' s' : ''
  const rip = p.ripMin === p.ripMax ? `${p.ripMin}${u}` : `${p.ripMin}–${p.ripMax}${u}`
  // tenute del blocco skill: il RIR non ha senso su un isometrico, si chiude prima del proprio massimo
  const margine = unitaSecondi && p.ruolo ? 'chiudi 2–3 s prima del massimo' : `RIR ${p.rir}`
  return `${p.serie} × ${rip} · ${margine} · recupero ${p.recuperoSec} s`
}

/** True se le "ripetizioni" dell'esercizio sono secondi (isometrici, mobilità, stretching). */
export function inSecondi(esercizioId: string): boolean {
  const e = perId.get(esercizioId)
  if (e?.isometrico !== undefined) return e.isometrico
  return !!e && (e.gruppo === 'mobilita' || e.pattern === 'mobilita' || /isometric|plank|hold/i.test(e.nomeEn) || e.categoria === 'stretching')
}

/** Etichetta delle voci legate a una skill: "Skill · Leva frontale" (passo e propedeutiche) o "Potenziamento · …". */
export function etichettaSkill(pr: Prescrizione): string | undefined {
  if (!pr.skill || !SKILL[pr.skill]) return undefined
  return `${pr.ruolo === 'potenziamento' ? 'Potenziamento' : 'Skill'} · ${SKILL[pr.skill].nome}`
}

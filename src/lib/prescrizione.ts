import type { Prescrizione } from './generatore'
import { perId } from '../data/esercizi'

export function formatPrescrizione(p: Prescrizione, unitaSecondi: boolean): string {
  const u = unitaSecondi ? ' s' : ''
  const rip = p.ripMin === p.ripMax ? `${p.ripMin}${u}` : `${p.ripMin}–${p.ripMax}${u}`
  return `${p.serie} × ${rip} · RIR ${p.rir} · recupero ${p.recuperoSec} s`
}

/** True se le "ripetizioni" dell'esercizio sono secondi (isometrici, mobilità, stretching). */
export function inSecondi(esercizioId: string): boolean {
  const e = perId.get(esercizioId)
  if (e?.isometrico !== undefined) return e.isometrico
  return !!e && (e.gruppo === 'mobilita' || e.pattern === 'mobilita' || /isometric|plank|hold/i.test(e.nomeEn) || e.categoria === 'stretching')
}

import type { SedutaLog, SerieLog } from './db'
import { prescrizioneSostituto, type Piano } from './generatore'
import { perId } from '../data/esercizi'

/** Sedute completate del solo piano indicato (dopo una rigenerazione si riparte da 0, lo storico resta). */
export function seduteCompletate(log: SedutaLog[], pianoId: string): number {
  return log.filter((l) => l.completata && l.pianoId === pianoId).length
}

const arrotonda25 = (kg: number) => Math.round(kg / 2.5) * 2.5

/** Rampa di riscaldamento sul primo esercizio: 40%×8, 60%×5, 80%×3. Fino a 20 kg: una serie a vuoto / corpo libero. */
export function riscaldamento(kgLavoro: number): { kg: number; rip: number }[] {
  if (!Number.isFinite(kgLavoro) || kgLavoro <= 20) return [{ kg: 0, rip: 10 }]
  return [[0.4, 8], [0.6, 5], [0.8, 3]].map(([f, rip]) => ({ kg: arrotonda25(kgLavoro * f), rip }))
}

/**
 * Serie dell'ultima seduta completata (per data) che contiene l'esercizio.
 * Le sedute di scarico (settimana 5) sono ignorate: la settimana dopo il deload riparte dai carichi della 4ª.
 */
export function ultimoStorico(log: SedutaLog[], esercizioId: string): SerieLog[] {
  const candidate = log
    .filter((l) => l.completata && l.settimana !== 5 && l.serie.some((s) => s.esercizioId === esercizioId))
    .sort((a, b) => a.data.localeCompare(b.data))
  const ultima = candidate[candidate.length - 1]
  return ultima ? ultima.serie.filter((s) => s.esercizioId === esercizioId) : []
}

/**
 * Sostituisce un esercizio in una seduta mantenendo la prescrizione (immutabile).
 * Voci del blocco skill: vedi `prescrizioneSostituto` (fuori dalle liste della skill diventano voci normali).
 */
export function sostituisciEsercizio(piano: Piano, indiceSeduta: number, vecchioId: string, nuovoId: string): Piano {
  const seduta = piano.sedute[indiceSeduta]
  if (!seduta || seduta.esercizi.some((p) => p.esercizioId === nuovoId)) return piano // niente doppioni nella stessa seduta
  const nuovo = perId.get(nuovoId)
  const cambia = (p: Piano['sedute'][number]['esercizi'][number]) =>
    p.skill && nuovo && piano.profilo ? prescrizioneSostituto(p, nuovo, piano.profilo) : { ...p, esercizioId: nuovoId }
  return {
    ...piano,
    sedute: piano.sedute.map((s, i) =>
      i !== indiceSeduta ? s : { ...s, esercizi: s.esercizi.map((p) => (p.esercizioId === vecchioId ? cambia(p) : p)) }),
  }
}

/** Secondi rimanenti da un timestamp di fine (robusto a tab in background). */
export function tempoRimanente(fineMs: number, oraMs: number): number {
  return Math.max(0, Math.ceil((fineMs - oraMs) / 1000))
}

/**
 * Allinea le righe di una seduta in corso alle prescrizioni correnti (es. dopo una sostituzione in Scheda):
 * crea righe per gli id nuovi, conserva quelle esistenti, scarta gli id spariti solo se senza serie fatte.
 * Restituisce lo stesso oggetto se non c'è nulla da cambiare.
 */
export function riconciliaRighe<R extends { fatta: boolean }, P extends { esercizioId: string }>(
  righe: Record<string, R[]>, prs: P[], crea: (pr: P) => R[],
): Record<string, R[]> {
  const ids = new Set(prs.map((p) => p.esercizioId))
  const nuovi = prs.filter((p) => !righe[p.esercizioId])
  const scartati = Object.keys(righe).filter((id) => !ids.has(id) && !righe[id].some((r) => r.fatta))
  if (nuovi.length === 0 && scartati.length === 0) return righe
  const out: Record<string, R[]> = { ...righe }
  for (const id of scartati) delete out[id]
  for (const p of nuovi) out[p.esercizioId] = crea(p)
  return out
}

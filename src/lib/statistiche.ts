import type { SedutaLog } from './db'
import type { Esercizio, Gruppo } from '../types'

/** 1RM stimato (Epley), arrotondato a 0.1. */
export function e1rm(kg: number, rip: number): number {
  if (!(kg > 0) || !(rip > 0)) return 0
  if (rip === 1) return kg
  return Math.round(kg * (1 + rip / 30) * 10) / 10
}

export const GRUPPI: Gruppo[] = ['petto', 'dorso', 'spalle', 'bicipiti', 'tricipiti', 'avambracci', 'addome', 'lombari', 'glutei', 'quadricipiti', 'femorali', 'polpacci', 'adduttori', 'abduttori', 'collo', 'cardio', 'mobilita']

function inizioSettimana(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

export function serieSettimanaliPerGruppo(sedute: SedutaLog[], perId: Map<string, Esercizio>, settimanaISO?: string): Record<Gruppo, number> {
  const ini = inizioSettimana(settimanaISO ? new Date(settimanaISO) : new Date())
  const fine = new Date(ini); fine.setDate(fine.getDate() + 7)
  const r = {} as Record<Gruppo, number>
  for (const g of GRUPPI) r[g] = 0
  for (const s of sedute) {
    if (!s.completata) continue
    const d = new Date(s.data)
    if (d < ini || d >= fine) continue
    for (const x of s.serie) {
      const g = perId.get(x.esercizioId)?.gruppo
      if (g) r[g] = (r[g] ?? 0) + 1
    }
  }
  return r
}

export function andamentoE1rm(sedute: SedutaLog[], esercizioId: string): { data: string; e1rm: number }[] {
  const out: { data: string; e1rm: number }[] = []
  for (const s of sedute) {
    if (!s.completata) continue
    let best = 0
    for (const x of s.serie) if (x.esercizioId === esercizioId) best = Math.max(best, e1rm(x.kg, x.rip))
    if (best > 0) out.push({ data: s.data, e1rm: best })
  }
  return out.sort((a, b) => a.data.localeCompare(b.data))
}

export function eserciziRegistrati(sedute: SedutaLog[]): string[] {
  const n = new Map<string, number>()
  for (const s of sedute) if (s.completata) for (const x of s.serie) if (x.kg > 0 && x.rip > 0) n.set(x.esercizioId, (n.get(x.esercizioId) ?? 0) + 1)
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}

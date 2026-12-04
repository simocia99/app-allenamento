import { describe, it, expect } from 'vitest'
import { e1rm, serieSettimanaliPerGruppo, andamentoE1rm, eserciziRegistrati } from './statistiche'
import type { SedutaLog } from './db'
import type { Esercizio } from '../types'

const perId = new Map<string, Esercizio>([
  ['a', { id: 'a', gruppo: 'petto' } as Esercizio],
  ['b', { id: 'b', gruppo: 'dorso' } as Esercizio],
])
const s = (id: string, data: string, serie: [string, number, number][], completata = true): SedutaLog => ({
  id, pianoId: 'p', data, settimana: 1, indiceSeduta: 0, completata,
  serie: serie.map(([esercizioId, kg, rip]) => ({ esercizioId, kg, rip, rir: 2 })),
})

describe('e1rm', () => {
  it('Epley arrotondato a 0.1', () => {
    expect(e1rm(100, 5)).toBe(116.7)
    expect(e1rm(80, 1)).toBe(80)
    expect(e1rm(0, 5)).toBe(0)
    expect(e1rm(50, 0)).toBe(0)
  })
})
describe('serieSettimanaliPerGruppo', () => {
  it('conta solo sedute completate nella settimana ISO (lun-dom)', () => {
    const sedute = [
      s('1', '2026-12-02T10:00:00', [['a', 50, 8], ['a', 50, 8], ['b', 40, 8]]), // mer
      s('2', '2026-12-06T20:00:00', [['a', 50, 8]]), // dom stessa settimana
      s('3', '2026-12-07T09:00:00', [['a', 50, 8]]), // lun dopo
      s('4', '2026-11-30T09:00:00', [['b', 50, 8]]), // lun stessa
      s('5', '2026-12-03T09:00:00', [['a', 50, 8]], false),
    ]
    const r = serieSettimanaliPerGruppo(sedute, perId, '2026-12-04')
    expect(r.petto).toBe(3)
    expect(r.dorso).toBe(2)
    expect(r.spalle).toBe(0)
  })
})
describe('serieSettimanaliPerGruppo data locale', () => {
  it('data solo-giorno: lunedi e domenica restano nella stessa settimana', () => {
    const sedute = [s('1', '2026-11-30T00:30:00', [['a', 50, 8]]), s('2', '2026-12-06T23:30:00', [['a', 50, 8]])]
    expect(serieSettimanaliPerGruppo(sedute, perId, '2026-11-30').petto).toBe(2)
    expect(serieSettimanaliPerGruppo(sedute, perId, '2026-12-06').petto).toBe(2)
    expect(serieSettimanaliPerGruppo(sedute, perId, '2026-12-07').petto).toBe(0)
  })
})
describe('andamentoE1rm / eserciziRegistrati', () => {
  const sedute = [
    s('2', '2026-02-01T10:00:00', [['a', 60, 5], ['a', 70, 3]]),
    s('1', '2026-01-01T10:00:00', [['a', 50, 10], ['b', 20, 10]]),
    s('3', '2026-03-01T10:00:00', [['b', 20, 10]], false),
  ]
  it('migliore per seduta, ordinato per data, solo completate', () => {
    expect(andamentoE1rm(sedute, 'a')).toEqual([{ data: '2026-01-01T10:00:00', e1rm: 66.7 }, { data: '2026-02-01T10:00:00', e1rm: 77 }])
    expect(andamentoE1rm(sedute, 'b')).toHaveLength(1)
  })
  it('esercizi per frequenza', () => {
    expect(eserciziRegistrati([...sedute, s('4', '2026-04-01T10:00:00', [['b', 20, 10], ['b', 20, 10], ['b', 20, 10]])])).toEqual(['b', 'a'])
  })
})

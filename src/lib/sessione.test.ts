import { describe, it, expect } from 'vitest'
import { seduteCompletate, riscaldamento, ultimoStorico, sostituisciEsercizio, tempoRimanente } from './sessione'
import type { SedutaLog } from './db'
import type { Piano } from './generatore'

const log = (o: Partial<SedutaLog>): SedutaLog => ({ id: Math.random().toString(), pianoId: 'A', data: '2026-01-01T10:00:00.000Z', settimana: 1, indiceSeduta: 0, serie: [], completata: true, ...o })

describe('seduteCompletate', () => {
  it('conta solo completate del piano indicato', () => {
    const l = [log({}), log({}), log({ completata: false }), log({ pianoId: 'B' })]
    expect(seduteCompletate(l, 'A')).toBe(2)
    expect(seduteCompletate(l, 'B')).toBe(1)
    expect(seduteCompletate(l, 'C')).toBe(0)
  })
})

describe('riscaldamento', () => {
  it('rampa 40/60/80% arrotondata a 2,5', () => {
    expect(riscaldamento(100)).toEqual([{ kg: 40, rip: 8 }, { kg: 60, rip: 5 }, { kg: 80, rip: 3 }])
    expect(riscaldamento(52.5)).toEqual([{ kg: 20, rip: 8 }, { kg: 32.5, rip: 5 }, { kg: 42.5, rip: 3 }])
  })
  it('carico <= 20 kg: una serie a vuoto', () => {
    expect(riscaldamento(20)).toEqual([{ kg: 0, rip: 10 }])
    expect(riscaldamento(0)).toEqual([{ kg: 0, rip: 10 }])
  })
})

describe('ultimoStorico', () => {
  it('prende le serie della seduta completata più recente con quell\'esercizio', () => {
    const l = [
      log({ data: '2026-01-05T10:00:00.000Z', serie: [{ esercizioId: 'x', kg: 50, rip: 8, rir: 2 }] }),
      log({ data: '2026-01-12T10:00:00.000Z', serie: [{ esercizioId: 'x', kg: 55, rip: 8, rir: 2 }, { esercizioId: 'y', kg: 1, rip: 1, rir: 1 }, { esercizioId: 'x', kg: 55, rip: 7, rir: 2 }] }),
      log({ data: '2026-01-20T10:00:00.000Z', completata: false, serie: [{ esercizioId: 'x', kg: 99, rip: 8, rir: 2 }] }),
      log({ data: '2026-01-25T10:00:00.000Z', serie: [{ esercizioId: 'y', kg: 1, rip: 1, rir: 1 }] }),
    ]
    expect(ultimoStorico(l, 'x').map((s) => s.kg)).toEqual([55, 55])
    expect(ultimoStorico(l, 'z')).toEqual([])
  })
  it('salta le sedute di scarico (settimana 5): dopo il deload si riparte dalla settimana 4', () => {
    const l = [
      log({ data: '2026-02-01T10:00:00.000Z', settimana: 4, serie: [{ esercizioId: 'x', kg: 60, rip: 8, rir: 2 }] }),
      log({ data: '2026-02-08T10:00:00.000Z', settimana: 5, serie: [{ esercizioId: 'x', kg: 60, rip: 8, rir: 4 }, { esercizioId: 'x', kg: 30, rip: 8, rir: 4 }] }),
    ]
    expect(ultimoStorico(l, 'x').map((s) => s.kg)).toEqual([60])
  })
})

describe('sostituisciEsercizio', () => {
  const pr = (id: string) => ({ esercizioId: id, serie: 3, ripMin: 8, ripMax: 12, rir: 2, recuperoSec: 90 })
  const piano = { id: 'p', sedute: [{ nome: 'A', focus: [], esercizi: [pr('a'), pr('b')] }, { nome: 'B', focus: [], esercizi: [pr('a')] }] } as unknown as Piano
  it('sostituisce solo nella seduta indicata, senza mutare', () => {
    const n = sostituisciEsercizio(piano, 0, 'a', 'z')
    expect(n.sedute[0].esercizi.map((e) => e.esercizioId)).toEqual(['z', 'b'])
    expect(n.sedute[1].esercizi[0].esercizioId).toBe('a')
    expect(piano.sedute[0].esercizi[0].esercizioId).toBe('a')
    expect(n.sedute[0].esercizi[0].serie).toBe(3)
  })
})

describe('sostituisciEsercizio doppioni', () => {
  const pr = (id: string) => ({ esercizioId: id, serie: 3, ripMin: 8, ripMax: 12, rir: 2, recuperoSec: 90 })
  const piano = { id: 'p', sedute: [{ nome: 'A', focus: [], esercizi: [pr('a'), pr('b')] }] } as unknown as Piano
  it('rifiuta un esercizio già presente nella seduta', () => {
    expect(sostituisciEsercizio(piano, 0, 'a', 'b')).toBe(piano)
    expect(sostituisciEsercizio(piano, 5, 'a', 'z')).toBe(piano)
  })
})

describe('tempoRimanente', () => {
  it('calcola dai timestamp, mai negativo', () => {
    expect(tempoRimanente(10_000, 4_000)).toBe(6)
    expect(tempoRimanente(10_000, 9_001)).toBe(1)
    expect(tempoRimanente(10_000, 12_000)).toBe(0)
  })
})

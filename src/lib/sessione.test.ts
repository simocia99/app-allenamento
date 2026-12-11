import { describe, it, expect } from 'vitest'
import { seduteCompletate, riscaldamento, ultimoStorico, sostituisciEsercizio, tempoRimanente, riconciliaRighe } from './sessione'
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

describe('riconciliaRighe', () => {
  type R = { kg: number; fatta: boolean }
  type P = { esercizioId: string }
  const pr = (id: string): P => ({ esercizioId: id })
  const crea = (p: P): R[] => [{ kg: p.esercizioId.length, fatta: false }]

  it('aggiunge righe fresche per un nuovo id', () => {
    const r = riconciliaRighe<R, P>({ a: [{ kg: 1, fatta: false }] }, [pr('a'), pr('nuovo')], crea)
    expect(r.nuovo).toEqual([{ kg: 5, fatta: false }])
  })
  it('lascia intatte le righe esistenti', () => {
    const a = [{ kg: 50, fatta: true }]
    expect(riconciliaRighe<R, P>({ a }, [pr('a')], crea).a).toBe(a)
  })
  it('scarta un id rimosso senza serie fatte', () => {
    const r = riconciliaRighe<R, P>({ a: [{ kg: 1, fatta: false }], b: [{ kg: 1, fatta: false }] }, [pr('a')], crea)
    expect(Object.keys(r)).toEqual(['a'])
  })
  it('mantiene un id rimosso con serie fatte', () => {
    const b = [{ kg: 1, fatta: true }]
    expect(riconciliaRighe<R, P>({ a: [{ kg: 1, fatta: false }], b }, [pr('a')], crea).b).toBe(b)
  })
  it('restituisce lo stesso oggetto se non cambia nulla', () => {
    const righe = { a: [{ kg: 1, fatta: false }] }
    expect(riconciliaRighe<R, P>(righe, [pr('a')], crea)).toBe(righe)
  })
})

describe('sostituisciEsercizio: voci del blocco skill', () => {
  const profilo = { sesso: 'M', eta: 30, altezzaCm: 178, pesoKg: 78, obiettivo: 'massa', esperienza: 'intermedio', giorni: 4, durataMin: 60, dotazione: ['corpo_libero', 'sbarra', 'anelli'], infortuni: [], attivita: 'moderato' }
  const passo = { esercizioId: 'cali_tuck_front_lever', serie: 4, ripMin: 10, ripMax: 15, rir: 2, recuperoSec: 150, nota: 'Tenuta: i valori sono secondi.', skill: 'front_lever', ruolo: 'skill' }
  const piano = { id: 'p', profilo, sedute: [{ nome: 'A', focus: [], esercizi: [passo] }] } as unknown as Piano
  const dopo = (nuovo: string) => sostituisciEsercizio(piano, 0, 'cali_tuck_front_lever', nuovo).sedute[0].esercizi[0]
  it('sostituto nelle liste della skill e dello stesso tipo: tiene skill, ruolo e nota', () => {
    expect(dopo('cali_advanced_tuck_front_lever')).toEqual({ ...passo, esercizioId: 'cali_advanced_tuck_front_lever' })
  })
  it('sostituto fuori dalle liste: via skill, ruolo e nota, ripetizioni normali', () => {
    const n = dopo('Barbell_Squat')
    expect(n.esercizioId).toBe('Barbell_Squat')
    expect(n.skill).toBeUndefined()
    expect(n.ruolo).toBeUndefined()
    expect(n.nota ?? '').not.toMatch(/secondi/)
    expect(n.serie).toBe(4)
    expect([n.ripMin, n.ripMax]).not.toEqual([10, 15])
  })
  it('sostituto nelle liste ma dinamico al posto di una tenuta: i secondi non diventano ripetizioni', () => {
    const n = dopo('Pullups')
    expect(n.skill).toBeUndefined()
    expect(n.nota ?? '').not.toMatch(/secondi/)
    expect([n.ripMin, n.ripMax]).not.toEqual([10, 15])
  })
})

import { describe, it, expect } from 'vitest'
import { posizione, prescrizioneSettimana, prossimoCarico } from './progressione'
import type { Piano, Prescrizione, SedutaTpl } from './generatore'
import type { Profilo } from '../types'

const PROFILO: Profilo = {
  sesso: 'M', eta: 30, altezzaCm: 178, pesoKg: 78, obiettivo: 'massa', esperienza: 'intermedio',
  giorni: 3, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato',
}
const seduta = (nome: string): SedutaTpl => ({ nome, focus: [], esercizi: [] })
const piano = (giorni: number): Piano => ({
  id: 'x', creatoIl: '2026-12-04', profilo: PROFILO, split: 'test', settimane: 5,
  sedute: Array.from({ length: giorni }, (_, i) => seduta(`S${i}`)), spiegazioni: [], avvisi: [], attivo: true,
})
const PR: Prescrizione = { esercizioId: 'a', serie: 4, ripMin: 6, ripMax: 10, rir: 2, recuperoSec: 120 }

describe('posizione', () => {
  it('inizio', () => expect(posizione(piano(3), 0)).toEqual({ settimana: 1, indiceSeduta: 0, deload: false }))
  it('3 giorni, 13 completate → settimana 5 deload', () => {
    expect(posizione(piano(3), 13)).toEqual({ settimana: 5, indiceSeduta: 1, deload: true })
  })
  it('ciclo ogni 5 settimane', () => {
    expect(posizione(piano(4), 20)).toEqual({ settimana: 1, indiceSeduta: 0, deload: false })
    expect(posizione(piano(2), 7)).toEqual({ settimana: 4, indiceSeduta: 1, deload: false })
  })
  it('dipende solo dalle sedute completate del piano attivo (dopo rigenerazione si riparte da 0)', () => {
    const vecchio = piano(4)
    const nuovo = piano(3)
    expect(posizione(vecchio, 9).settimana).toBe(3)
    expect(posizione(nuovo, 0)).toEqual({ settimana: 1, indiceSeduta: 0, deload: false })
    expect(posizione(nuovo, 4)).toEqual({ settimana: 2, indiceSeduta: 1, deload: false })
  })
  it('input non valido non lancia', () => {
    expect(posizione(piano(3), -5)).toEqual({ settimana: 1, indiceSeduta: 0, deload: false })
    expect(posizione(piano(0), 3).indiceSeduta).toBe(0)
  })
})

describe('prescrizioneSettimana', () => {
  it('settimana 5 = deload, metà serie e più RIR', () => {
    for (const serie of [1, 2, 3, 4, 5]) {
      const d = prescrizioneSettimana({ ...PR, serie }, 5)
      expect(d.serie).toBe(Math.max(1, Math.round(serie / 2)))
      expect(d.rir).toBeGreaterThan(PR.rir)
    }
  })
  it('settimane 1–3 invariate', () => {
    for (const w of [1, 2, 3]) expect(prescrizioneSettimana(PR, w)).toEqual(PR)
  })
  it('settimana 4: RIR −1 ma mai sotto 1', () => {
    expect(prescrizioneSettimana(PR, 4).rir).toBe(1)
    expect(prescrizioneSettimana({ ...PR, rir: 1 }, 4).rir).toBe(1)
    expect(prescrizioneSettimana(PR, 4).serie).toBe(PR.serie)
  })
  it('non muta l\'input', () => {
    const copia = { ...PR }
    prescrizioneSettimana(PR, 5)
    expect(PR).toEqual(copia)
  })
})

describe('prossimoCarico', () => {
  it('storico vuoto', () => {
    const r = prossimoCarico([], PR)
    expect(r.kg).toBe(0)
    expect(r.motivo).toMatch(/Scegli un carico/)
  })
  it('tutte le serie a ripMax con RIR ≥ target → +2,5 kg', () => {
    const r = prossimoCarico([{ kg: 60, rip: 10, rir: 2 }, { kg: 60, rip: 10, rir: 2 }, { kg: 60, rip: 11, rir: 3 }], PR)
    expect(r.kg).toBe(62.5)
    expect(r.motivo.length).toBeGreaterThan(0)
  })
  it('kg ≥ 100 → +5% arrotondato a 2,5', () => {
    expect(prossimoCarico([{ kg: 100, rip: 10, rir: 2 }], PR).kg).toBe(105)
    expect(prossimoCarico([{ kg: 140, rip: 10, rir: 2 }], PR).kg).toBe(147.5)
  })
  it('isolamento con manubri → +1 kg; isolamento ai cavi → +2,5; composto con bilanciere invariato', () => {
    const top = [{ kg: 12, rip: 10, rir: 2 }, { kg: 12, rip: 10, rir: 2 }]
    expect(prossimoCarico(top, PR, { attrezzo: 'manubri', multiarticolare: false, pattern: 'isolamento' }).kg).toBe(13)
    expect(prossimoCarico(top, PR, { attrezzo: 'cavi', multiarticolare: false, pattern: 'isolamento' }).kg).toBe(14.5)
    expect(prossimoCarico([{ kg: 100, rip: 10, rir: 2 }], PR, { attrezzo: 'bilanciere', multiarticolare: true, pattern: 'squat' }).kg).toBe(105)
    expect(prossimoCarico([{ kg: 100, rip: 10, rir: 2 }], PR, { attrezzo: 'macchine', multiarticolare: true, pattern: 'squat' }).kg).toBe(102.5)
    expect(prossimoCarico([{ kg: 12, rip: 8, rir: 2 }], PR, { attrezzo: 'manubri', multiarticolare: false, pattern: 'isolamento' }).kg).toBe(12)
  })
  it('isolamento con kettlebell → solo ripetizioni, stesso carico', () => {
    const r = prossimoCarico([{ kg: 12, rip: 10, rir: 2 }, { kg: 12, rip: 12, rir: 3 }], PR, { attrezzo: 'kettlebell', multiarticolare: false, pattern: 'isolamento' })
    expect(r.kg).toBe(12)
    expect(r.motivo).toMatch(/kettlebell successivo/)
    expect(r.motivo).toMatch(/2\+ ripetizioni/)
  })
  it('RIR sotto target → stesso carico', () => {
    expect(prossimoCarico([{ kg: 60, rip: 10, rir: 1 }], PR).kg).toBe(60)
  })
  it('ripetizioni intermedie → stesso carico', () => {
    expect(prossimoCarico([{ kg: 60, rip: 8, rir: 2 }, { kg: 60, rip: 10, rir: 2 }], PR).kg).toBe(60)
  })
  it('sotto ripMin → stesso carico', () => {
    const r = prossimoCarico([{ kg: 60, rip: 4, rir: 0 }], PR)
    expect(r.kg).toBe(60)
    expect(r.motivo.length).toBeGreaterThan(0)
  })
  it('corpo libero (kg 0) a tetto → variante più difficile', () => {
    const r = prossimoCarico([{ kg: 0, rip: 10, rir: 2 }], PR)
    expect(r.kg).toBe(0)
    expect(r.motivo).toMatch(/variante/)
  })
})

describe('prescrizioneSettimana – passo della skill', () => {
  const passo: Prescrizione = { esercizioId: 'cali_tuck_front_lever', serie: 4, ripMin: 10, ripMax: 15, rir: 2, recuperoSec: 150, skill: 'front_lever', ruolo: 'skill' }
  it('settimana 4: qualità costante (RIR invariato)', () => {
    expect(prescrizioneSettimana(passo, 4)).toEqual(passo)
  })
  it('settimana 5: metà delle serie, nota di scarico senza avanzamento', () => {
    const s = prescrizioneSettimana(passo, 5)
    expect(s.serie).toBe(2)
    expect(s.nota).toMatch(/niente proposta di avanzamento/)
    expect(s.skill).toBe('front_lever')
  })
})

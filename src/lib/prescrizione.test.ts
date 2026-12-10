import { describe, it, expect } from 'vitest'
import { formatPrescrizione, inSecondi } from './prescrizione'

describe('prescrizione', () => {
  it('plank e stretching in secondi, alzata normale in ripetizioni', () => {
    expect(inSecondi('Plank')).toBe(true)
    expect(inSecondi('90_90_Hamstring')).toBe(true)
    expect(inSecondi('Barbell_Curl')).toBe(false)
    expect(inSecondi('inesistente')).toBe(false)
  })
  it('usa il flag isometrico quando presente', () => {
    expect(inSecondi('cali_tuck_front_lever')).toBe(true)
    expect(inSecondi('cali_hollow_body')).toBe(true)
    expect(inSecondi('cali_pike_push_up')).toBe(false)
    expect(inSecondi('cali_muscle_up')).toBe(false)
  })
  it('formatta range e valore singolo con unità', () => {
    const pr = { esercizioId: 'x', serie: 3, ripMin: 8, ripMax: 12, rir: 2, recuperoSec: 90 }
    expect(formatPrescrizione(pr, false)).toBe('3 × 8–12 · RIR 2 · recupero 90 s')
    expect(formatPrescrizione({ ...pr, ripMin: 30, ripMax: 30 }, true)).toBe('3 × 30 s · RIR 2 · recupero 90 s')
  })
})

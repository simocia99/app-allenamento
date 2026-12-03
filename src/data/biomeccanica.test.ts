import { describe, it, expect } from 'vitest'
import type { Gruppo, Pattern } from '../types'
import { BIO_GRUPPI, BIO_PATTERN } from './biomeccanica.it'

const GRUPPI: Gruppo[] = [
  'petto', 'dorso', 'spalle', 'bicipiti', 'tricipiti', 'avambracci', 'addome', 'lombari', 'glutei',
  'quadricipiti', 'femorali', 'polpacci', 'adduttori', 'abduttori', 'collo', 'cardio', 'mobilita',
]

const PATTERN: Pattern[] = [
  'spinta_orizzontale', 'spinta_verticale', 'tirata_orizzontale', 'tirata_verticale', 'squat', 'hinge',
  'affondo', 'core', 'isolamento', 'pliometria', 'olimpico', 'trasporto', 'cardio', 'mobilita',
]

const nonVuota = (s: unknown) => typeof s === 'string' && s.trim().length > 0

describe('BIO_GRUPPI', () => {
  it('copre esattamente i 17 gruppi', () => {
    expect(Object.keys(BIO_GRUPPI).sort()).toEqual([...GRUPPI].sort())
  })

  it.each(GRUPPI)('%s ha muscoli e note valorizzati', (g) => {
    const voce = BIO_GRUPPI[g]
    expect(voce).toBeDefined()
    expect(nonVuota(voce.note)).toBe(true)
    if (g !== 'cardio' && g !== 'mobilita') expect(voce.muscoli.length).toBeGreaterThanOrEqual(1)
    for (const m of voce.muscoli) {
      expect(nonVuota(m.nome)).toBe(true)
      expect(nonVuota(m.azione)).toBe(true)
      expect(nonVuota(m.articolazione)).toBe(true)
    }
  })
})

describe('BIO_PATTERN', () => {
  it('copre esattamente i 14 pattern', () => {
    expect(Object.keys(BIO_PATTERN).sort()).toEqual([...PATTERN].sort())
  })

  it.each(PATTERN)('%s ha articolazioni, piano, descrizione, errori e sicurezza', (p) => {
    const voce = BIO_PATTERN[p]
    expect(voce).toBeDefined()
    expect(voce.articolazioni.length).toBeGreaterThanOrEqual(1)
    voce.articolazioni.forEach((a) => expect(nonVuota(a)).toBe(true))
    expect(nonVuota(voce.piano)).toBe(true)
    expect(nonVuota(voce.descrizione)).toBe(true)
    expect(voce.errori.length).toBeGreaterThanOrEqual(2)
    voce.errori.forEach((e) => expect(nonVuota(e)).toBe(true))
    expect(voce.sicurezza.length).toBeGreaterThanOrEqual(2)
    voce.sicurezza.forEach((s) => expect(nonVuota(s)).toBe(true))
  })
})

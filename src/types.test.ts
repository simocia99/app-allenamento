import { describe, expect, it } from 'vitest'
import type { Profilo } from './types'

describe('types', () => {
  it('accetta un profilo valido', () => {
    const p: Profilo = {
      sesso: 'M', eta: 30, altezzaCm: 175, pesoKg: 70, obiettivo: 'massa',
      esperienza: 'principiante', giorni: 3, durataMin: 60,
      dotazione: ['palestra'], infortuni: [], attivita: 'moderato',
    }
    expect(p.giorni).toBe(3)
  })
})

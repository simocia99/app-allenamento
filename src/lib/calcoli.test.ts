import { describe, it, expect } from 'vitest'
import { bmi, bmr, tdee, obiettivoCalorico, validaProfilo } from './calcoli'
import type { Profilo } from '../types'

const M: Profilo = { sesso: 'M', eta: 30, altezzaCm: 180, pesoKg: 80, obiettivo: 'massa', esperienza: 'intermedio', giorni: 4, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato' }
const F: Profilo = { ...M, sesso: 'F', altezzaCm: 165, pesoKg: 60 }

describe('calcoli', () => {
  it('bmr Mifflin-St Jeor', () => {
    expect(bmr(M)).toBe(1780)
    expect(bmr(F)).toBe(1320.25)
  })
  it('bmr guard', () => {
    expect(bmr({ ...M, eta: 0 })).toBe(0)
    expect(bmr({ ...M, altezzaCm: 0 })).toBe(0)
    expect(Number.isNaN(bmr({ ...M, pesoKg: NaN }))).toBe(false)
  })
  it('tdee', () => {
    expect(tdee(M)).toBeCloseTo(1780 * 1.55, 5)
    expect(tdee({ ...M, eta: 0 })).toBe(0)
  })
  it('bmi', () => {
    expect(bmi(80, 180)).toBe(24.7)
    expect(bmi(80, 0)).toBe(0)
    expect(Number.isFinite(bmi(80, 0))).toBe(true)
    expect(bmi(0, 180)).toBe(0)
  })
  it('obiettivoCalorico', () => {
    const o = obiettivoCalorico(M)
    expect(o.kcal).toBe(Math.round(1780 * 1.55 * 1.1))
    expect(o.proteineG).toBe(160)
    expect(o.nota).toMatch(/stime/i)
    const d = obiettivoCalorico({ ...M, obiettivo: 'dimagrimento' })
    expect(d.kcal).toBe(Math.round(1780 * 1.55 * 0.8))
    expect(d.proteineG).toBe(176)
    expect(d.nota).toMatch(/8.?10/)
    expect(obiettivoCalorico({ ...M, obiettivo: 'forza' }).proteineG).toBe(144)
  })
  it('validaProfilo', () => {
    expect(validaProfilo(M)).toEqual([])
    expect(validaProfilo({ eta: 0, altezzaCm: 0 }).length).toBeGreaterThanOrEqual(2)
    expect(validaProfilo({}).length).toBeGreaterThanOrEqual(8)
    expect(validaProfilo({ ...M, giorni: 7 as never }).length).toBe(1)
    expect(validaProfilo({ ...M, dotazione: [] }).length).toBe(1)
    expect(validaProfilo({ ...M, eta: 30.5 }).length).toBe(1)
  })
})

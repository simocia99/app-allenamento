import { describe, it, expect } from 'vitest'
import { classify, type SourceExercise } from './classify'
import src from './source/exercises.json'

const all = src as SourceExercise[]
const byId = (id: string) => {
  const e = all.find((x) => x.id === id)
  if (!e) throw new Error('missing ' + id)
  return e
}

describe('classify', () => {
  it('Barbell Squat', () => {
    const r = classify(byId('Barbell_Squat'))
    expect(r.gruppo).toBe('quadricipiti')
    expect(r.pattern).toBe('squat')
    expect(r.zone).toContain('ginocchio')
    expect(r.attrezzo).toBe('bilanciere')
    expect(r.multiarticolare).toBe(true)
  })
  it('Wide-Grip Lat Pulldown', () => {
    const r = classify(byId('Wide-Grip_Lat_Pulldown'))
    expect(r.pattern).toBe('tirata_verticale')
    expect(r.gruppo).toBe('dorso')
  })
  it('Romanian Deadlift', () => {
    const r = classify(byId('Romanian_Deadlift'))
    expect(r.pattern).toBe('hinge')
    expect(r.zone).toContain('schiena_bassa')
  })
  it('null equipment/mechanic, no images', () => {
    const s: SourceExercise = {
      id: 'x', name: 'Mystery Move', force: null, level: 'beginner', mechanic: null,
      equipment: null, primaryMuscles: ['chest'], secondaryMuscles: [], instructions: [],
      category: 'strength', images: [],
    }
    const r = classify(s)
    expect(r.attrezzo).toBe('altro')
    expect(r.multiarticolare).toBe(false)
    expect(r.livello).toBe('principiante')
  })
  it('stretching -> mobilita', () => {
    const e = all.find((x) => x.category === 'stretching')!
    const r = classify(e)
    expect(r.gruppo).toBe('mobilita')
    expect(r.pattern).toBe('mobilita')
  })
  it('abdominal crunch -> core', () => {
    const r = classify(byId('Crunches'))
    expect(r.pattern).toBe('core')
    expect(r.gruppo).toBe('addome')
  })
  it('cardio category', () => {
    const e = all.find((x) => x.category === 'cardio')!
    const r = classify(e)
    expect(r.gruppo).toBe('cardio')
    expect(r.pattern).toBe('cardio')
  })
  it('body only -> corpo_libero', () => {
    expect(classify(byId('Crunches')).attrezzo).toBe('corpo_libero')
  })
  it('pull-up -> tirata_verticale', () => {
    expect(classify(byId('Pullups')).pattern).toBe('tirata_verticale')
  })
  it('Bent Over Barbell Row -> tirata_orizzontale', () => {
    expect(classify(byId('Bent_Over_Barbell_Row')).pattern).toBe('tirata_orizzontale')
  })
  it('Bench Press -> spinta_orizzontale with spalla & gomito', () => {
    const r = classify(byId('Barbell_Bench_Press_-_Medium_Grip'))
    expect(r.pattern).toBe('spinta_orizzontale')
    expect(r.zone).toEqual(expect.arrayContaining(['spalla', 'gomito']))
  })
  it('bench as furniture does not make a press', () => {
    for (const n of ['Lying High Bench Barbell Curl', 'Flat Bench Lying Leg Raise']) {
      const e = all.find((x) => x.name === n)!
      expect(e, n).toBeDefined()
      expect(classify(e).pattern, n).not.toBe('spinta_orizzontale')
    }
  })
  it('overhead triceps extensions also load the shoulder', () => {
    for (const n of ['Standing Dumbbell Triceps Extension', 'Decline Dumbbell Triceps Extension', 'Cable Rope Overhead Triceps Extension',
      'Triceps Overhead Extension with Rope', 'Seated Triceps Press', 'Standing Overhead Barbell Triceps Extension', 'Kettlebell Overhead Triceps Extension',
      'EZ-Bar Skullcrusher', 'Lying Triceps Press']) {
      const e = all.find((x) => x.name === n)!
      expect(e, n).toBeDefined()
      expect(classify(e).zone, n).toEqual(expect.arrayContaining(['spalla', 'gomito']))
    }
  })
  it('pushdowns and kickbacks stay elbow-only', () => {
    for (const n of ['Triceps Pushdown', 'Tricep Dumbbell Kickback', 'Triceps Pushdown - Rope Attachment']) {
      const e = all.find((x) => x.name === n)!
      expect(classify(e).zone, n).not.toContain('spalla')
    }
  })
  it('every non-mobilita non-cardio exercise has a zone', () => {
    const empty = all.filter((e) => {
      const r = classify(e)
      return r.gruppo !== 'mobilita' && r.gruppo !== 'cardio' && r.zone.length === 0
    })
    expect(empty.map((e) => e.name)).toEqual([])
  })
})

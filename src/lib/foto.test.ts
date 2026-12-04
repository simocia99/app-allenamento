import { describe, it, expect } from 'vitest'
import { dimensioniScalate } from './foto'
describe('dimensioniScalate', () => {
  it('scala il lato lungo', () => {
    expect(dimensioniScalate(4000, 3000, 1280)).toEqual({ w: 1280, h: 960 })
    expect(dimensioniScalate(3000, 4000, 1280)).toEqual({ w: 960, h: 1280 })
  })
  it('non ingrandisce', () => { expect(dimensioniScalate(800, 600, 1280)).toEqual({ w: 800, h: 600 }) })
})

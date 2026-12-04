import { describe, it, expect } from 'vitest'
import { parseDecimale } from './numeri'

describe('parseDecimale', () => {
  it('accetta virgola e punto', () => {
    expect(parseDecimale('80,5')).toBe(80.5)
    expect(parseDecimale('80.5')).toBe(80.5)
    expect(parseDecimale(' 72 ')).toBe(72)
  })
  it('vuoto o non numerico → null', () => {
    expect(parseDecimale('')).toBeNull()
    expect(parseDecimale('   ')).toBeNull()
    expect(parseDecimale('abc')).toBeNull()
    expect(parseDecimale('8,0,5')).toBeNull()
  })
})

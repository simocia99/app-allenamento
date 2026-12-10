import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { skillDisponibili, leggiLivelliSkill, salvaLivelloSkill, validaLivelliSkill, passoCorrente } from './skill'
import { validaProfilo } from './calcoli'
import { db } from './db'
import type { Profilo } from '../types'

const P: Profilo = { sesso: 'M', eta: 30, altezzaCm: 180, pesoKg: 80, obiettivo: 'massa', esperienza: 'intermedio', giorni: 4, durataMin: 60, dotazione: ['corpo_libero'], infortuni: [], attivita: 'moderato' }
const trova = (p: Profilo, id: string) => skillDisponibili(p).find((x) => x.skill.id === id)!

beforeEach(async () => { for (const t of db.tables) await t.clear() })

describe('skillDisponibili', () => {
  it('front lever senza sbarra né anelli: motivo con gli attrezzi', () => {
    expect(trova(P, 'front_lever').motivo).toBe('Serve una sbarra o gli anelli')
  })
  it('con la sbarra o con la palestra il front lever è disponibile; gli anelli no con la sola palestra', () => {
    expect(trova({ ...P, dotazione: ['sbarra'] }, 'front_lever').motivo).toBeUndefined()
    expect(trova({ ...P, dotazione: ['palestra'] }, 'front_lever').motivo).toBeUndefined()
    expect(trova({ ...P, dotazione: ['palestra'] }, 'back_lever').motivo).toBeUndefined() // sbarra in alternativa
  })
  it('planche con infortunio al polso: motivo con la zona', () => {
    expect(trova({ ...P, infortuni: ['polso'] }, 'planche').motivo).toBe('Sconsigliata con problemi al polso')
  })
  it('floor skill disponibili con il solo corpo libero', () => {
    expect(trova(P, 'verticale').motivo).toBeUndefined()
    expect(trova(P, 'pistol_squat').motivo).toBeUndefined()
  })
  it('profilo vecchio senza dotazione né infortuni non va in errore', () => {
    expect(() => skillDisponibili({ ...P, dotazione: undefined as never, infortuni: undefined as never })).not.toThrow()
  })
})

describe('livelli skill', () => {
  it('lettura vuota, salvataggio, aggiornamento', async () => {
    expect(await leggiLivelliSkill()).toEqual({})
    await salvaLivelloSkill('planche', 2)
    await salvaLivelloSkill('verticale', -1)
    await salvaLivelloSkill('planche', 3)
    expect(await leggiLivelliSkill()).toEqual({ planche: 3, verticale: -1 })
  })
  it('rifiuta passo non valido', async () => {
    await expect(salvaLivelloSkill('planche', 99)).rejects.toThrow()
    await expect(salvaLivelloSkill('planche', -2)).rejects.toThrow()
    await expect(salvaLivelloSkill('planche', 1.5)).rejects.toThrow()
  })
  it('validaLivelliSkill', () => {
    expect(validaLivelliSkill({ planche: 0, verticale: -1 })).toBe(true)
    expect(validaLivelliSkill('x')).toBe(false)
    expect(validaLivelliSkill(null)).toBe(false)
    expect(validaLivelliSkill([1])).toBe(false)
    expect(validaLivelliSkill({ planche: 1.5 })).toBe(false)
    expect(validaLivelliSkill({ planche: -2 })).toBe(false)
    expect(validaLivelliSkill({ planche: '1' })).toBe(false)
    expect(validaLivelliSkill({ inventata: 1 })).toBe(false)
  })
  it('passoCorrente: nome del passo o propedeutiche', () => {
    expect(passoCorrente('planche', undefined)).toBeUndefined()
    expect(passoCorrente('planche', -1)).toBe('Propedeutiche')
    expect(passoCorrente('planche', 0)).toMatch(/planche/i)
  })
})

describe('validaProfilo con skill', () => {
  const ok: Profilo = { ...P, skill: ['planche', 'verticale'] }
  it('2 skill ok, profilo senza skill ok', () => {
    expect(validaProfilo(ok)).toEqual([])
    expect(validaProfilo(P)).toEqual([])
  })
  it('più di 2 skill rifiutato', () => {
    expect(validaProfilo({ ...P, skill: ['planche', 'verticale', 'l_sit'] }).join()).toMatch(/al massimo 2 skill/)
  })
  it('id sconosciuti o duplicati rifiutati', () => {
    expect(validaProfilo({ ...P, skill: ['boh' as never] }).join()).toMatch(/skill/i)
    expect(validaProfilo({ ...P, skill: ['planche', 'planche'] }).join()).toMatch(/skill/i)
  })
})

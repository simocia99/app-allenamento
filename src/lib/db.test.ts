import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, salvaProfilo, leggiProfilo } from './db'
import type { Profilo } from '../types'

const P: Profilo = { sesso: 'M', eta: 30, altezzaCm: 180, pesoKg: 80, obiettivo: 'massa', esperienza: 'intermedio', giorni: 4, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato' }

describe('db profilo', () => {
  beforeEach(async () => { await db.profilo.clear(); await db.pesate.clear() })
  it('salva e rilegge, aggiunge pesata solo se il peso cambia', async () => {
    expect(await leggiProfilo()).toBeUndefined()
    await salvaProfilo(P)
    await salvaProfilo({ ...P, eta: 31 })
    expect((await leggiProfilo())?.eta).toBe(31)
    expect(await db.pesate.count()).toBe(1)
    await salvaProfilo({ ...P, pesoKg: 79 })
    expect(await db.pesate.count()).toBe(2)
  })
})

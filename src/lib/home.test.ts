import { describe, expect, it } from 'vitest'
import { chiaveLocale, giorniConSeduta, iniziali, minutiStimati, saluto, settimanaCorrente } from './home'
import type { SedutaLog } from './db'

describe('saluto', () => {
  it('cambia con l’ora', () => {
    expect(saluto(5)).toBe('Buongiorno')
    expect(saluto(12)).toBe('Buongiorno')
    expect(saluto(13)).toBe('Buon pomeriggio')
    expect(saluto(17)).toBe('Buon pomeriggio')
    expect(saluto(18)).toBe('Buonasera')
    expect(saluto(23)).toBe('Buonasera')
    expect(saluto(0)).toBe('Buonasera')
    expect(saluto(4)).toBe('Buonasera')
  })
})

describe('settimanaCorrente', () => {
  it('parte dal lunedì e segna oggi (giovedì)', () => {
    const g = settimanaCorrente(new Date(2026, 11, 3, 15, 30)) // gio 3 dicembre 2026
    expect(g.map((x) => x.sigla)).toEqual(['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'])
    expect(g.map((x) => x.numero)).toEqual([30, 1, 2, 3, 4, 5, 6])
    expect(g[0].chiave).toBe('2026-11-30')
    expect(g.filter((x) => x.oggi).map((x) => x.sigla)).toEqual(['Gio'])
  })
  it('di domenica resta nella settimana iniziata lunedì', () => {
    const g = settimanaCorrente(new Date(2026, 11, 6, 23, 59))
    expect(g[0].chiave).toBe('2026-11-30')
    expect(g[6].oggi).toBe(true)
  })
  it('di lunedì a mezzanotte il lunedì è oggi', () => {
    const g = settimanaCorrente(new Date(2026, 11, 7, 0, 0))
    expect(g[0].chiave).toBe('2026-12-07')
    expect(g[0].oggi).toBe(true)
  })
  it('attraversa il cambio d’anno', () => {
    const g = settimanaCorrente(new Date(2027, 0, 1))
    expect(g.map((x) => x.chiave)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })
})

describe('giorniConSeduta', () => {
  it('solo sedute completate, in data locale', () => {
    const l = (data: string, completata: boolean): SedutaLog => ({ id: data, pianoId: 'p', data, settimana: 1, indiceSeduta: 0, serie: [], completata })
    const d = new Date(2026, 11, 2, 19, 0)
    const s = giorniConSeduta([l(d.toISOString(), true), l(new Date(2026, 11, 3, 8).toISOString(), false)])
    expect([...s]).toEqual([chiaveLocale(d)])
  })
})

describe('minutiStimati e iniziali', () => {
  it('stima come il generatore', () => {
    expect(minutiStimati({ nome: 'A', focus: [], esercizi: [{ esercizioId: 'x', serie: 3, ripMin: 8, ripMax: 10, rir: 2, recuperoSec: 80 }], cardio: { tipo: 'bici', minuti: 20, intensita: 'z2' } })).toBe(26)
  })
  it('iniziali', () => {
    expect(iniziali('simone rossi')).toBe('SR')
    expect(iniziali('  Anna ')).toBe('A')
    expect(iniziali('')).toBe('')
    expect(iniziali(undefined)).toBe('')
  })
})

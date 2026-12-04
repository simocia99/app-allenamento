import { describe, expect, it } from 'vitest'
import { chiaveLocale, giorniConSeduta, iniziali, minutiStimati, prossimaSeduta, saluto, settimanaCorrente } from './home'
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

describe('prossimaSeduta', () => {
  const pr = { esercizioId: 'Pushups', serie: 3, ripMin: 8, ripMax: 10, rir: 2, recuperoSec: 90 }
  const piano = {
    id: 'p1', creatoIl: '2026-01-01', profilo: {} as never, split: 'AB', settimane: 5 as const, spiegazioni: [], avvisi: [], attivo: true,
    sedute: [{ nome: 'A', focus: [], esercizi: [pr] }, { nome: 'B', focus: [], esercizi: [pr] }],
  }
  const log = (id: string, completata: boolean, extra: Partial<SedutaLog> = {}): SedutaLog =>
    ({ id, pianoId: 'p1', data: `2026-02-${id.padStart(2, '0')}T10:00:00Z`, settimana: 1, indiceSeduta: 0, serie: [], completata, ...extra })
  const fatte = (n: number) => Array.from({ length: n }, (_, i) => log(String(i + 1), true))

  it('senza sedute: prima seduta, settimana 1', () => {
    expect(prossimaSeduta(piano, [])).toMatchObject({ indice: 0, settimana: 1, inCorso: false, seduta: { nome: 'A' } })
  })
  it('il contatore delle settimane avanza con le sedute completate (solo del piano attivo)', () => {
    expect(prossimaSeduta(piano, fatte(3))).toMatchObject({ indice: 1, settimana: 2, seduta: { nome: 'B' } })
    expect(prossimaSeduta(piano, [...fatte(2), log('9', true, { pianoId: 'altro' })])).toMatchObject({ indice: 0, settimana: 2 })
  })
  it('settimana 5 = scarico (dopo 8 sedute di un piano da 2 giorni)', () => {
    expect(prossimaSeduta(piano, fatte(8)).settimana).toBe(5)
    expect(prossimaSeduta(piano, fatte(10)).settimana).toBe(1)
  })
  it('una seduta aperta ha la precedenza su posizione()', () => {
    const r = prossimaSeduta(piano, [...fatte(3), log('20', false, { indiceSeduta: 0, settimana: 1 })])
    expect(r).toMatchObject({ inCorso: true, indice: 0, settimana: 1, seduta: { nome: 'A' } })
  })
  it('seduta aperta con indice fuori range: indice da posizione()', () => {
    expect(prossimaSeduta(piano, [log('20', false, { indiceSeduta: 7, settimana: 3 })])).toMatchObject({ inCorso: true, indice: 0, settimana: 3 })
  })
  it('piano senza sedute: seduta undefined (nessun crash)', () => {
    expect(prossimaSeduta({ ...piano, sedute: [] }, []).seduta).toBeUndefined()
  })
})

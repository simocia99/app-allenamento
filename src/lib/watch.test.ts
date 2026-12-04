import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, type SedutaLog } from './db'
import { numero, parseWatch, trovaSeduta, importaWatch, ESEMPIO_WATCH } from './watch'

const COMPLETO = `ALLENAMENTO-WATCH v1
fine=2026-12-04T10:32:00+01:00
fc_media=128,4 bpm
fc_max=171
fc_min=88
campioni=412
kcal=356,7 kcal
peso=80,2 kg`
const ATTESO = { fcMedia: 128.4, fcMax: 171, fcMin: 88, kcal: 356.7, campioni: 412, peso: 80.2, fine: new Date('2026-12-04T10:32:00+01:00').toISOString() }

describe('parseWatch', () => {
  it('parsa il formato completo', () => {
    expect(parseWatch(COMPLETO)).toEqual({ ok: true, dati: ATTESO })
  })
  it('tollera minuscolo, ":", CRLF e spazi', () => {
    const t = '  allenamento-watch V1 \r\n  FINE : 2026-12-04T10:32:00+01:00 \r\nFC_Media: 128,4 bpm\r\n fc_max = 171\r\nfc_min=88\r\ncampioni=412\r\nKcal=356,7 kcal\r\npeso= 80,2 kg\r\n'
    expect(parseWatch(t)).toEqual({ ok: true, dati: ATTESO })
  })
  it('forma a liste', () => {
    const r = parseWatch('ALLENAMENTO-WATCH v1\nbattito=72;80;95\nkcal=1,2; 3,4')
    expect(r).toEqual({ ok: true, dati: { fcMedia: 82.3, fcMax: 95, fcMin: 72, campioni: 3, kcal: 4.6, peso: null, fine: null } })
  })
  it('liste su righe successive finché non arriva un\'altra chiave', () => {
    const r = parseWatch('ALLENAMENTO-WATCH v1\nbattito=\n70\n80\n90 count/min\nkcal=1\n2\n3')
    expect(r).toMatchObject({ ok: true, dati: { fcMedia: 80, fcMax: 90, fcMin: 70, campioni: 3, kcal: 6 } })
  })
  it('data mancante o non valida -> fine null', () => {
    expect(parseWatch('ALLENAMENTO-WATCH v1\nfc_max=150')).toMatchObject({ ok: true, dati: { fine: null } })
    expect(parseWatch('ALLENAMENTO-WATCH v1\nfine=boh\nfc_max=150')).toMatchObject({ ok: true, dati: { fine: null } })
  })
  it('senza intestazione -> errore', () => {
    expect(parseWatch('ciao a tutti')).toEqual({ ok: false, errore: 'Negli appunti non ci sono dati del Watch. Esegui prima il Comando "Dati allenamento".' })
    expect(parseWatch('')).toMatchObject({ ok: false })
  })
  it('intestazione senza valori utili -> errore', () => {
    expect(parseWatch('ALLENAMENTO-WATCH v1\nfine=2026-12-04T10:32:00+01:00')).toEqual({ ok: false, errore: 'Il Comando non ha trovato dati di Salute nelle ultime 2 ore.' })
  })
  it('valori fuori range ignorati', () => {
    const r = parseWatch('ALLENAMENTO-WATCH v1\nfc_media=300\nfc_max=20\nfc_min=100\nkcal=6000\npeso=10')
    expect(r).toEqual({ ok: true, dati: { fcMedia: null, fcMax: null, fcMin: 100, kcal: null, campioni: null, peso: null, fine: null } })
    expect(parseWatch('ALLENAMENTO-WATCH v1\npeso=400\nkcal=-1')).toMatchObject({ ok: false })
  })
  it('l\'esempio è valido', () => {
    expect(parseWatch(ESEMPIO_WATCH).ok).toBe(true)
  })
})

describe('numero e separatori', () => {
  it('separatori', () => {
    const c: [string, number][] = [['1.234,5', 1234.5], ['1,234.5', 1234.5], ['1.234', 1234], ['80.2', 80.2], ['80,2', 80.2], ['356,7 kcal', 356.7]]
    for (const [i, o] of c) expect(numero(i)).toBe(o)
  })
  it('kcal con migliaia e fc_media=1.234 fuori range', () => {
    expect(parseWatch('ALLENAMENTO-WATCH v1\nkcal=1.234,5 kcal')).toMatchObject({ ok: true, dati: { kcal: 1234.5 } })
    expect(parseWatch('ALLENAMENTO-WATCH v1\nfc_media=1.234\nfc_max=150')).toMatchObject({ ok: true, dati: { fcMedia: null } })
  })
  it('segno meno e testo spurio -> null', () => {
    expect(numero('-5')).toBeNull()
    expect(numero('80-90')).toBeNull()
    expect(parseWatch('ALLENAMENTO-WATCH v1\nfc_max=80-90')).toMatchObject({ ok: false })
  })
  it('solo campioni non è un dato utile', () => {
    expect(parseWatch('ALLENAMENTO-WATCH v1\ncampioni=5')).toEqual({ ok: false, errore: 'Il Comando non ha trovato dati di Salute nelle ultime 2 ore.' })
  })
})

const S = (id: string, data: string, completata = true): SedutaLog => ({ id, pianoId: 'p', data, settimana: 1, indiceSeduta: 0, serie: [], completata })

describe('trovaSeduta', () => {
  const fine = new Date('2026-12-04T10:32:00+01:00')
  it('sceglie la più vicina entro 4 ore, solo completate', () => {
    const l = [S('a', '2026-12-04T07:00:00+01:00'), S('b', '2026-12-04T10:00:00+01:00'), S('c', '2026-12-04T10:30:00+01:00', false)]
    expect(trovaSeduta(l, fine)?.id).toBe('b')
  })
  it('null oltre 4 ore; 4 ore esatte incluse', () => {
    expect(trovaSeduta([S('a', '2026-12-04T05:00:00+01:00')], fine)).toBeNull()
    expect(trovaSeduta([S('a', '2026-12-04T06:32:00+01:00')], fine)?.id).toBe('a')
  })
})

describe('importaWatch', () => {
  beforeEach(async () => { await db.sedute.clear(); await db.pesate.clear() })
  const ora = new Date('2026-12-04T11:00:00+01:00')

  it('scrive watch sulla seduta vicina', async () => {
    await db.sedute.put(S('s1', '2026-12-04T10:00:00+01:00'))
    const r = await importaWatch(COMPLETO, { ora })
    expect(r).toEqual({ ok: true, sedutaId: 's1', pesoAggiunto: true })
    expect((await db.sedute.get('s1'))?.watch).toEqual({
      fcMedia: 128.4, fcMax: 171, fcMin: 88, kcal: 356.7, campioni: 412, fine: ATTESO.fine, importatoIl: ora.toISOString(),
    })
    const p = await db.pesate.toArray()
    expect(p).toHaveLength(1)
    expect(p[0]).toMatchObject({ kg: 80.2, data: ATTESO.fine })
  })
  it('fine null -> usa ora come riferimento', async () => {
    await db.sedute.put(S('s1', '2026-12-04T10:30:00+01:00'))
    const r = await importaWatch('ALLENAMENTO-WATCH v1\nfc_max=150', { ora })
    expect(r).toMatchObject({ ok: true, sedutaId: 's1', pesoAggiunto: false })
    expect((await db.sedute.get('s1'))?.watch?.fine).toBe(ora.toISOString())
  })
  it('nessuna seduta vicina -> scegli (ultime 10 completate); con sedutaId scrive lì', async () => {
    for (let i = 1; i <= 12; i++) await db.sedute.put(S(`x${i}`, `2026-11-${String(i).padStart(2, '0')}T10:00:00+01:00`))
    await db.sedute.put(S('nc', '2026-11-30T10:00:00+01:00', false))
    const r = await importaWatch(COMPLETO, { ora })
    expect(r.ok).toBe(false)
    if (r.ok || !('scegli' in r)) throw new Error('atteso scegli')
    expect(r.scegli.map(s => s.id)).toEqual(['x12', 'x11', 'x10', 'x9', 'x8', 'x7', 'x6', 'x5', 'x4', 'x3'])
    expect(await db.pesate.count()).toBe(0)
    const r2 = await importaWatch(COMPLETO, { ora, sedutaId: 'x2' })
    expect(r2).toMatchObject({ ok: true, sedutaId: 'x2' })
    expect((await db.sedute.get('x2'))?.watch?.fcMax).toBe(171)
  })
  it('sedutaId inesistente -> errore, nulla scritto', async () => {
    const r = await importaWatch(COMPLETO, { ora, sedutaId: 'zz' })
    expect(r).toMatchObject({ ok: false, errore: expect.any(String) })
    expect(await db.pesate.count()).toBe(0)
  })
  it('seconda importazione identica: niente pesata duplicata, watch sovrascritto', async () => {
    await db.sedute.put(S('s1', '2026-12-04T10:00:00+01:00'))
    await importaWatch(COMPLETO, { ora })
    const ora2 = new Date('2026-12-04T12:00:00+01:00')
    const r = await importaWatch(COMPLETO, { ora: ora2 })
    expect(r).toEqual({ ok: true, sedutaId: 's1', pesoAggiunto: false })
    expect(await db.pesate.count()).toBe(1)
    expect((await db.sedute.get('s1'))?.watch?.importatoIl).toBe(ora2.toISOString())
  })
  it('peso diverso (>= 0,05) lo stesso giorno viene aggiunto', async () => {
    await db.sedute.put(S('s1', '2026-12-04T10:00:00+01:00'))
    await db.pesate.put({ id: 'w', data: '2026-12-04T08:00:00+01:00', kg: 80.1 })
    const r = await importaWatch(COMPLETO, { ora })
    expect(r).toMatchObject({ ok: true, pesoAggiunto: true })
    expect(await db.pesate.count()).toBe(2)
  })
  it('testo non valido: nessuna scrittura', async () => {
    await db.sedute.put(S('s1', '2026-12-04T10:00:00+01:00'))
    const r = await importaWatch('roba a caso', { ora })
    expect(r).toMatchObject({ ok: false, errore: expect.stringContaining('Negli appunti') })
    expect((await db.sedute.get('s1'))?.watch).toBeUndefined()
    expect(await db.pesate.count()).toBe(0)
  })
})

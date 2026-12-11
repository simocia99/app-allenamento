import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import JSZip from 'jszip'
import { db } from './db'
import { esportaBackup, importaBackup, infoBackup, nomeFileBackup } from './backup'

const BYTES = new Uint8Array([255, 216, 255, 224, 1, 2, 3, 4, 5, 250])
async function svuota() { for (const t of db.tables) await t.clear() }
async function popola() {
  await db.profilo.put({ id: 'me', aggiornatoIl: 'x', pesoKg: 80, altezzaCm: 180, eta: 30 } as never)
  await db.piani.put({ id: 'p1', attivo: true, creatoIl: 'x', sedute: [] } as never)
  await db.sedute.put({ id: 's1', pianoId: 'p1', data: '2026-01-01', settimana: 1, indiceSeduta: 0, serie: [], completata: true })
  await db.pesate.put({ id: 'w1', data: '2026-01-01', kg: 80 })
  await db.impostazioni.put({ chiave: 'ultimoBackup', valore: 'ieri' })
  await db.foto.put({ id: 'f1', data: '2026-01-02', vista: 'fronte', blob: new Blob([BYTES], { type: 'image/jpeg' }) })
}
async function conteggi() { return Promise.all(db.tables.map(t => t.count())) }
async function bytesFoto() { return new Uint8Array(await (await db.foto.get('f1'))!.blob.arrayBuffer()) }
async function zipConDati(dati: unknown, extra: Record<string, Uint8Array> = {}) {
  const z = new JSZip(); z.file('dati.json', JSON.stringify(dati))
  for (const [k, v] of Object.entries(extra)) z.file(k, v)
  return z.generateAsync({ type: 'blob' })
}
const base = { versione: 1, esportatoIl: 'x', profilo: [], piani: [], sedute: [], pesate: [], impostazioni: [], foto: [] }

describe('backup', () => {
  beforeEach(async () => { await svuota(); await popola() })

  it('roundtrip esporta -> svuota -> importa', async () => {
    const blob = await esportaBackup(true)
    await svuota()
    const r = await importaBackup(blob)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.conteggi).toMatchObject({ profilo: 1, piani: 1, sedute: 1, pesate: 1, impostazioni: 1, foto: 1 })
    expect(await db.profilo.get('me')).toMatchObject({ pesoKg: 80 })
    expect((await db.sedute.get('s1'))?.completata).toBe(true)
    expect((await db.foto.get('f1'))?.vista).toBe('fronte')
    expect(Array.from(await bytesFoto())).toEqual(Array.from(BYTES))
  })
  it('senza foto: nessuna voce foto/ e foto []', async () => {
    const z = await JSZip.loadAsync(await esportaBackup(false))
    expect(Object.keys(z.files).some(n => n.startsWith('foto/'))).toBe(false)
    expect(JSON.parse(await z.file('dati.json')!.async('string')).foto).toEqual([])
  })
  it('con foto: zip contiene foto/<id>.jpg', async () => {
    const z = await JSZip.loadAsync(await esportaBackup(true))
    expect(z.file('foto/f1.jpg')).not.toBeNull()
  })
  it('non-zip: ok false, dati invariati', async () => {
    const prima = await conteggi()
    const r = await importaBackup(new Blob(['non sono uno zip']))
    expect(r).toEqual({ ok: false, errore: 'File non valido' })
    expect(await conteggi()).toEqual(prima)
  })
  it('versione 99: ok false, dati invariati', async () => {
    const prima = await conteggi()
    const r = await importaBackup(await zipConDati({ ...base, versione: 99 }))
    expect(r).toEqual({ ok: false, errore: 'Versione del backup non supportata' })
    expect(await conteggi()).toEqual(prima)
  })
  it('foto con file mancante: ok false, dati invariati', async () => {
    const prima = await conteggi()
    const r = await importaBackup(await zipConDati({ ...base, foto: [{ id: 'z', data: 'd', vista: 'lato', file: 'foto/z.jpg' }] }))
    expect(r.ok).toBe(false)
    expect(await conteggi()).toEqual(prima)
  })
  it('forma non valida: ok false, dati invariati', async () => {
    const prima = await conteggi()
    expect((await importaBackup(await zipConDati({ ...base, sedute: [{ nome: 'senza id' }] }))).ok).toBe(false)
    expect((await importaBackup(await zipConDati({ ...base, pesate: 'no' }))).ok).toBe(false)
    expect(await conteggi()).toEqual(prima)
  })
  it('seduta senza serie / piano senza sedute: ok false, dati invariati', async () => {
    const prima = await conteggi()
    const r1 = await importaBackup(await zipConDati({ ...base, sedute: [{ id: 's', pianoId: 'p', data: 'd', completata: true }] }))
    expect(r1).toEqual({ ok: false, errore: 'Backup non valido: sedute' })
    const r2 = await importaBackup(await zipConDati({ ...base, piani: [{ id: 'p', creatoIl: 'x', attivo: true }] }))
    expect(r2).toEqual({ ok: false, errore: 'Backup non valido: piani' })
    expect(await conteggi()).toEqual(prima)
  })
  it('backup senza foto: conFoto false nel dati.json e le foto attuali restano', async () => {
    const blob = await esportaBackup(false)
    const z = await JSZip.loadAsync(blob)
    expect(JSON.parse(await z.file('dati.json')!.async('string')).conFoto).toBe(false)
    expect(await infoBackup(blob)).toEqual({ conFoto: false })
    await db.pesate.clear()
    const r = await importaBackup(blob)
    expect(r.ok).toBe(true)
    expect(await db.pesate.count()).toBe(1)
    expect(await db.foto.count()).toBe(1)
    expect(Array.from(await bytesFoto())).toEqual(Array.from(BYTES))
  })
  it('backup completo: le foto vengono sostituite', async () => {
    const blob = await esportaBackup(true)
    expect(await infoBackup(blob)).toEqual({ conFoto: true })
    await db.foto.put({ id: 'f2', data: '2026-02-02', vista: 'lato', blob: new Blob([BYTES], { type: 'image/jpeg' }) })
    const r = await importaBackup(blob)
    expect(r.ok).toBe(true)
    expect(await db.foto.get('f2')).toBeUndefined()
    expect(await db.foto.count()).toBe(1)
  })
  it('conFoto assente: con foto vuote le foto attuali restano', async () => {
    const r = await importaBackup(await zipConDati({ ...base }))
    expect(r.ok).toBe(true)
    expect(await db.foto.count()).toBe(1)
    expect(await infoBackup(await zipConDati({ ...base }))).toEqual({ conFoto: false })
  })
  it('profilo con o senza nome; nome non testuale rifiutato', async () => {
    const prof = { id: 'me', aggiornatoIl: 'x', pesoKg: 70, altezzaCm: 170, eta: 40 }
    expect((await importaBackup(await zipConDati({ ...base, profilo: [prof] }))).ok).toBe(true)
    expect((await importaBackup(await zipConDati({ ...base, profilo: [{ ...prof, nome: 'Anna' }] }))).ok).toBe(true)
    expect((await db.profilo.get('me'))?.nome).toBe('Anna')
    expect(await importaBackup(await zipConDati({ ...base, profilo: [{ ...prof, nome: 42 }] }))).toEqual({ ok: false, errore: 'Backup non valido: profilo' })
  })
  it('backup completo: l’avatar (data URL in impostazioni) fa il giro esporta → importa', async () => {
    const avatar = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
    await db.impostazioni.put({ chiave: 'avatar', valore: avatar })
    const blob = await esportaBackup(true)
    await svuota()
    expect((await importaBackup(blob)).ok).toBe(true)
    expect((await db.impostazioni.get('avatar'))?.valore).toBe(avatar)
  })
  it('backup senza foto: l’avatar non viene esportato', async () => {
    await db.impostazioni.put({ chiave: 'avatar', valore: 'data:image/jpeg;base64,AAAA' })
    const z = await JSZip.loadAsync(await esportaBackup(false))
    const dati = JSON.parse(await z.file('dati.json')!.async('string'))
    expect(dati.impostazioni.map((i: { chiave: string }) => i.chiave)).toEqual(['ultimoBackup'])
  })
  it('import senza foto: l’avatar attuale resta (anche se il file ne contiene uno vecchio)', async () => {
    await db.impostazioni.put({ chiave: 'avatar', valore: 'data:image/jpeg;base64,ATTUALE' })
    const r = await importaBackup(await zipConDati({ ...base, conFoto: false, impostazioni: [{ chiave: 'avatar', valore: 'data:image/jpeg;base64,VECCHIO' }, { chiave: 'x', valore: 1 }] }))
    expect(r.ok).toBe(true)
    expect((await db.impostazioni.get('avatar'))?.valore).toBe('data:image/jpeg;base64,ATTUALE')
    expect((await db.impostazioni.get('x'))?.valore).toBe(1)
    expect(await db.impostazioni.get('ultimoBackup')).toBeUndefined()
  })
  it('import senza foto e senza avatar attuale: nessun avatar', async () => {
    const r = await importaBackup(await zipConDati({ ...base, conFoto: false }))
    expect(r.ok).toBe(true)
    expect(await db.impostazioni.get('avatar')).toBeUndefined()
  })
  it('import completo: l’avatar viene sostituito da quello del backup', async () => {
    await db.impostazioni.put({ chiave: 'avatar', valore: 'data:image/jpeg;base64,ATTUALE' })
    const r = await importaBackup(await zipConDati({ ...base, conFoto: true, impostazioni: [{ chiave: 'avatar', valore: 'data:image/jpeg;base64,BACKUP' }] }))
    expect(r.ok).toBe(true)
    expect((await db.impostazioni.get('avatar'))?.valore).toBe('data:image/jpeg;base64,BACKUP')
  })
  it('nomeFileBackup', () => {
    expect(nomeFileBackup(new Date(2026, 11, 4))).toBe('allenamento-backup-2026-12-04.zip')
  })

  describe('watch', () => {
    const W = { fcMedia: 120, fcMax: 160, fcMin: null, kcal: 300, campioni: 10, fine: '2026-01-01T10:00:00.000Z', importatoIl: '2026-01-01T11:00:00.000Z' }
    const seduta = { id: 's1', pianoId: 'p1', data: '2026-01-01', settimana: 1, indiceSeduta: 0, serie: [], completata: true }
    it('roundtrip di una seduta con watch', async () => {
      await db.sedute.put({ ...seduta, watch: W })
      const blob = await esportaBackup(false)
      await svuota()
      expect((await importaBackup(blob)).ok).toBe(true)
      expect((await db.sedute.get('s1'))?.watch).toEqual(W)
    })
    it('watch malformato rifiutato', async () => {
      for (const watch of ['x', { ...W, fcMedia: 'x' }, { ...W, fine: 5 }]) {
        const r = await importaBackup(await zipConDati({ ...base, sedute: [{ ...seduta, watch }] }))
        expect(r).toEqual({ ok: false, errore: 'Backup non valido: sedute' })
      }
    })
  })
})

describe('livelliSkill nel backup', () => {
  it('round-trip', async () => {
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { planche: 2, verticale: -1 } })
    const r = await importaBackup(await esportaBackup(true))
    expect(r.ok).toBe(true)
    expect((await db.impostazioni.get('livelliSkill'))?.valore).toEqual({ planche: 2, verticale: -1 })
  })
  it.each([['stringa', 'x'], ['intero negativo', { planche: -2 }], ['non intero', { planche: 1.2 }], ['array', [1]], ['null', null]])('rifiuta valore malformato: %s', async (_n, valore) => {
    const r = await importaBackup(await zipConDati({ ...base, impostazioni: [{ chiave: 'livelliSkill', valore }] }))
    expect(r.ok).toBe(false)
  })
  it('importa il valore ripulito: id ignoti scartati, passi fuori scala portati all’ultimo', async () => {
    const r = await importaBackup(await zipConDati({ ...base, impostazioni: [{ chiave: 'livelliSkill', valore: { planche: 99, zzz: 1, verticale: 0 } }] }))
    expect(r.ok).toBe(true)
    expect((await db.impostazioni.get('livelliSkill'))?.valore).toEqual({ planche: 4, verticale: 0 })
  })
  it('backup senza livelliSkill resta valido', async () => {
    expect((await importaBackup(await zipConDati(base))).ok).toBe(true)
  })
})

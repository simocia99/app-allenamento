import JSZip from 'jszip'
import { db, type FotoProgresso } from './db'

const TABELLE = ['profilo', 'piani', 'sedute', 'pesate', 'impostazioni'] as const
type Esito = { ok: true; conteggi: Record<string, number> } | { ok: false; errore: string }

const str = (x: unknown) => typeof x === 'string'
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
const arr = (x: unknown): x is unknown[] => Array.isArray(x)
const VALIDATORI: Record<(typeof TABELLE)[number] | 'foto', (r: Record<string, unknown>) => boolean> = {
  profilo: r => r.id === 'me' && num(r.pesoKg) && num(r.altezzaCm) && num(r.eta),
  sedute: r => str(r.id) && str(r.pianoId) && str(r.data) && typeof r.completata === 'boolean' && arr(r.serie)
    && r.serie.every(x => isObj(x) && str(x.esercizioId) && num(x.kg) && num(x.rip) && num(x.rir)),
  piani: r => str(r.id) && str(r.creatoIl) && typeof r.attivo === 'boolean' && arr(r.sedute)
    && r.sedute.every(s => isObj(s) && str(s.nome) && arr(s.esercizi)
      && s.esercizi.every(e => isObj(e) && str(e.esercizioId) && num(e.serie) && num(e.ripMin) && num(e.ripMax) && num(e.rir) && num(e.recuperoSec))),
  pesate: r => str(r.id) && str(r.data) && num(r.kg),
  foto: r => str(r.id) && str(r.data) && ['fronte', 'lato', 'retro'].includes(r.vista as string),
  impostazioni: r => str(r.chiave),
}

export function nomeFileBackup(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `allenamento-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.zip`
}

export async function esportaBackup(conFoto: boolean): Promise<Blob> {
  const [profilo, piani, sedute, pesate, impostazioni, foto] = await db.transaction('r', [db.profilo, db.piani, db.sedute, db.pesate, db.impostazioni, db.foto], () => Promise.all([
    db.profilo.toArray(), db.piani.toArray(), db.sedute.toArray(), db.pesate.toArray(), db.impostazioni.toArray(),
    conFoto ? db.foto.toArray() : Promise.resolve([] as FotoProgresso[]),
  ]))
  const zip = new JSZip()
  const fotoMeta = foto.map(f => {
    const file = `foto/${f.id}.jpg`
    zip.file(file, f.blob)
    return { id: f.id, data: f.data, vista: f.vista, file }
  })
  zip.file('dati.json', JSON.stringify({ versione: 1, esportatoIl: new Date().toISOString(), profilo, piani, sedute, pesate, impostazioni, foto: fotoMeta }))
  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip' })
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

export async function importaBackup(file: Blob): Promise<Esito> {
  let zip: JSZip
  try { zip = await JSZip.loadAsync(file) } catch { return { ok: false, errore: 'File non valido' } }
  const entry = zip.file('dati.json')
  if (!entry) return { ok: false, errore: 'File non valido: dati.json mancante' }
  let dati: unknown
  try { dati = JSON.parse(await entry.async('string')) } catch { return { ok: false, errore: 'File non valido: dati.json illeggibile' } }
  if (!isObj(dati)) return { ok: false, errore: 'File non valido' }
  if (dati.versione !== 1) return { ok: false, errore: 'Versione del backup non supportata' }

  for (const t of [...TABELLE, 'foto'] as const) {
    const arr = dati[t]
    if (!Array.isArray(arr) || !arr.every(r => isObj(r) && VALIDATORI[t](r))) return { ok: false, errore: `Backup non valido: ${t}` }
  }
  const fotoMeta = dati.foto as Record<string, unknown>[]
  const viste = ['fronte', 'lato', 'retro']
  const blobs: FotoProgresso[] = []
  try {
    for (const m of fotoMeta) {
      const f = typeof m.file === 'string' ? zip.file(m.file) : null
      if (!f || typeof m.data !== 'string' || !viste.includes(m.vista as string)) return { ok: false, errore: 'File non valido: foto mancante nel backup' }
      const buf = await f.async('arraybuffer')
      blobs.push({ id: m.id as string, data: m.data, vista: m.vista as FotoProgresso['vista'], blob: new Blob([buf], { type: 'image/jpeg' }) })
    }
  } catch { return { ok: false, errore: 'File non valido' } }

  try {
    await db.transaction('rw', [db.profilo, db.piani, db.sedute, db.pesate, db.impostazioni, db.foto], async () => {
      await Promise.all([db.profilo.clear(), db.piani.clear(), db.sedute.clear(), db.pesate.clear(), db.impostazioni.clear(), db.foto.clear()])
      await db.profilo.bulkPut(dati.profilo as never[])
      await db.piani.bulkPut(dati.piani as never[])
      await db.sedute.bulkPut(dati.sedute as never[])
      await db.pesate.bulkPut(dati.pesate as never[])
      await db.impostazioni.bulkPut(dati.impostazioni as never[])
      await db.foto.bulkPut(blobs)
    })
  } catch { return { ok: false, errore: 'Importazione fallita: i dati attuali non sono stati modificati' } }
  const conteggi: Record<string, number> = {}
  for (const t of TABELLE) conteggi[t] = (dati[t] as unknown[]).length
  conteggi.foto = blobs.length
  return { ok: true, conteggi }
}

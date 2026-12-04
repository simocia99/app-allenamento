import { db, type SedutaLog, type WatchSeduta } from './db'

export interface DatiWatch { fcMedia: number | null; fcMax: number | null; fcMin: number | null; kcal: number | null; campioni: number | null; peso: number | null; pesoData: string | null; fine: string | null }
export type EsitoParse = { ok: true; dati: DatiWatch } | { ok: false; errore: string }
export type { WatchSeduta }
export type EsitoImport = { ok: true; sedutaId: string; pesoAggiunto: boolean } | { ok: false; errore: string } | { ok: false; scegli: SedutaLog[] }

const ERR_NO_DATI = 'Negli appunti non ci sono dati del Watch. Esegui prima il Comando "Dati allenamento".'
const ERR_VUOTO = 'Il Comando non ha trovato dati di Salute nelle ultime 2 ore.'
const QUATTRO_ORE = 4 * 3600 * 1000

const inRange = (n: number | null, min: number, max: number): number | null => (n !== null && n >= min && n <= max ? n : null)
const tondo1 = (n: number) => Math.round(n * 10) / 10

/** Numero all'italiana o all'inglese; accetta solo "numero + unità" (niente segno meno né testo spurio, es. "80-90" -> null). */
export function numero(s: string): number | null {
  const m = s.trim().match(/^(\d[\d.,]*)\s*([^\d\-+.,]*)$/)
  if (!m) return null
  const t = m[1]
  const dot = t.lastIndexOf('.'), com = t.lastIndexOf(',')
  let norm: string
  if (dot >= 0 && com >= 0) {
    const dec = Math.max(dot, com) === dot ? '.' : ','
    const mig = dec === '.' ? ',' : '.'
    if (t.split(dec).length > 2) return null
    norm = t.split(mig).join('').replace(dec, '.')
  } else if (com >= 0) {
    if (t.split(',').length > 2) return null
    norm = t.replace(',', '.')
  } else if (dot >= 0) {
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) norm = t.split('.').join('')
    else if (t.split('.').length === 2) norm = t
    else return null
  } else norm = t
  const n = Number(norm)
  return Number.isFinite(n) ? n : null
}
function numeri(voci: string[]): number[] {
  return voci.map(numero).filter((n): n is number => n !== null)
}

export function parseWatch(testo: string): EsitoParse {
  const righe = testo.split(/\r\n|\r|\n/)
  const iniz = righe.findIndex(r => r.trim() !== '')
  if (iniz < 0 || !/^allenamento-watch\b/i.test(righe[iniz].trim())) return { ok: false, errore: ERR_NO_DATI }

  const campi = new Map<string, string[]>()
  let corrente: string[] | null = null
  for (const riga of righe.slice(iniz + 1)) {
    const m = riga.match(/^\s*([a-z_]+)\s*[=:](.*)$/i)
    if (m) {
      corrente = campi.get(m[1].toLowerCase()) ?? []
      campi.set(m[1].toLowerCase(), corrente)
      corrente.push(...m[2].split(';'))
    } else if (corrente) corrente.push(...riga.split(';'))
  }
  const voci = (k: string) => (campi.get(k) ?? []).map(v => v.trim()).filter(v => v !== '')
  const scalare = (k: string) => { const v = voci(k); return v.length ? numero(v[0]) : null }

  // Battito: valori espliciti, altrimenti derivati dalla lista "battito".
  const fc = numeri(voci('battito')).filter(n => n >= 25 && n <= 250)
  const daLista = fc.length
    ? { media: tondo1(fc.reduce((a, b) => a + b, 0) / fc.length), max: Math.max(...fc), min: Math.min(...fc), n: fc.length }
    : null
  const fcMedia = inRange(scalare('fc_media'), 25, 250) ?? daLista?.media ?? null
  const fcMax = inRange(scalare('fc_max'), 25, 250) ?? daLista?.max ?? null
  const fcMin = inRange(scalare('fc_min'), 25, 250) ?? daLista?.min ?? null
  const campRaw = scalare('campioni')
  const campioni = campRaw !== null && campRaw >= 0 ? Math.round(campRaw) : (daLista?.n ?? null)

  const k = numeri(voci('kcal'))
  const kcal = inRange(k.length ? tondo1(k.reduce((a, b) => a + b, 0)) : null, 0, 5000)
  const peso = inRange(scalare('peso'), 25, 350)

  const rawPd = voci('peso_data')[0]
  const tpd = rawPd ? Date.parse(rawPd) : NaN
  const pesoData = peso !== null && !Number.isNaN(tpd) ? new Date(tpd).toISOString() : null

  const rawFine = voci('fine')[0]
  const t = rawFine ? Date.parse(rawFine) : NaN
  const fine = Number.isNaN(t) ? null : new Date(t).toISOString()

  if ([fcMedia, fcMax, fcMin, kcal, peso].every(v => v === null)) return { ok: false, errore: ERR_VUOTO }
  return { ok: true, dati: { fcMedia, fcMax, fcMin, kcal, campioni, peso, pesoData, fine } }
}

/** Seduta completata più vicina a `fine` (entro 4 ore), preferendo quelle senza watch. */
export function trovaSeduta(sedute: SedutaLog[], fine: Date): SedutaLog | null {
  const vicine = sedute
    .filter(s => s.completata)
    .map(s => ({ s, d: Math.abs(Date.parse(s.data) - fine.getTime()) }))
    .filter(x => x.d <= QUATTRO_ORE)
    .sort((a, b) => a.d - b.d)
  return (vicine.find(x => !x.s.watch) ?? vicine[0])?.s ?? null
}

function stessoGiornoLocale(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export async function importaWatch(testo: string, opz: { ora?: Date; sedutaId?: string } = {}): Promise<EsitoImport> {
  const p = parseWatch(testo)
  if (!p.ok) return p
  const { dati } = p
  const ora = opz.ora ?? new Date()
  const fineData = dati.fine ? new Date(dati.fine) : ora
  const fineIso = fineData.toISOString()

  return db.transaction('rw', db.sedute, db.pesate, async (): Promise<EsitoImport> => {
    let seduta: SedutaLog | null | undefined
    if (opz.sedutaId) {
      seduta = await db.sedute.get(opz.sedutaId)
      if (!seduta) return { ok: false, errore: 'Seduta non trovata.' }
    } else {
      const tutte = await db.sedute.toArray()
      seduta = trovaSeduta(tutte, fineData)
      if (!seduta) {
        const scegli = tutte.filter(s => s.completata).sort((a, b) => Date.parse(b.data) - Date.parse(a.data)).slice(0, 10)
        return { ok: false, scegli }
      }
    }
    const watch: WatchSeduta = {
      fcMedia: dati.fcMedia, fcMax: dati.fcMax, fcMin: dati.fcMin, kcal: dati.kcal, campioni: dati.campioni,
      fine: fineIso, importatoIl: ora.toISOString(),
    }
    await db.sedute.put({ ...seduta, watch })

    let pesoAggiunto = false
    if (dati.peso !== null) {
      const kg = dati.peso
      const tutte = await db.pesate.toArray()
      let data = fineIso
      let esiste: boolean
      if (dati.pesoData) {
        data = dati.pesoData
        const g = new Date(data)
        esiste = tutte.some(x => stessoGiornoLocale(new Date(x.data), g) && Math.abs(x.kg - kg) < 0.05)
      } else {
        const ultima = [...tutte].sort((a, b) => Date.parse(a.data) - Date.parse(b.data)).pop()
        esiste = !!ultima && Math.abs(ultima.kg - kg) < 0.05
      }
      if (!esiste) {
        await db.pesate.add({ id: crypto.randomUUID(), data, kg })
        pesoAggiunto = true
      }
    }
    return { ok: true, sedutaId: seduta.id, pesoAggiunto }
  })
}

export const ESEMPIO_WATCH = `ALLENAMENTO-WATCH v1
fine=2026-12-04T10:32:00+01:00
fc_media=128,4 bpm
fc_max=171
fc_min=88
campioni=412
kcal=356,7 kcal
peso=80,2 kg
peso_data=2026-11-30T08:00:00+01:00`

import { ESERCIZI } from '../data/esercizi'
import { db } from './db'
import { imgUrl } from './immagini'
import type { Piano } from './generatore'

export const CACHE_IMMAGINI = 'immagini-esercizi'
const CONCORRENZA = 6

export function dedupe(paths: string[]): string[] {
  return [...new Set(paths.filter(Boolean))]
}

export function immaginiDelPiano(piano: Pick<Piano, 'sedute'> | undefined | null, catalogo: { id: string; immagini: string[] }[] = ESERCIZI): string[] {
  if (!piano) return []
  const perId = new Map(catalogo.map((e) => [e.id, e]))
  const out: string[] = []
  for (const s of piano.sedute) for (const p of s.esercizi) out.push(...(perId.get(p.esercizioId)?.immagini ?? []))
  return dedupe(out)
}

export function tutteLeImmagini(catalogo: { immagini: string[] }[] = ESERCIZI): string[] {
  return dedupe(catalogo.flatMap((e) => e.immagini))
}

export async function pianoAttivo(): Promise<Piano | undefined> {
  const tutti = await db.piani.toArray()
  return tutti.filter((p) => p.attivo).sort((a, b) => b.creatoIl.localeCompare(a.creatoIl))[0]
}

export async function scaricaImmagini(
  paths: string[],
  onProgress: (fatti: number, totale: number) => void,
  signal?: AbortSignal,
): Promise<{ ok: number; errori: number; spazioEsaurito: boolean }> {
  const lista = dedupe(paths)
  const totale = lista.length
  const cache = await caches.open(CACHE_IMMAGINI)
  let fatti = 0
  let ok = 0
  let errori = 0
  let prossimo = 0
  let spazioEsaurito = false
  onProgress(0, totale)

  async function lavora() {
    while (!signal?.aborted && !spazioEsaurito) {
      const i = prossimo++
      if (i >= totale) return
      const url = imgUrl(lista[i])
      try {
        if (await cache.match(url)) {
          ok++
        } else {
          const r = await fetch(url, { mode: 'cors', signal })
          if (r.ok) {
            await cache.put(url, r)
            ok++
          } else errori++
        }
      } catch (e) {
        if (signal?.aborted) return
        if (isQuota(e)) { spazioEsaurito = true; return } // spazio finito: inutile proseguire
        errori++
      }
      fatti++
      onProgress(fatti, totale)
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCORRENZA, totale) }, lavora))
  return { ok, errori, spazioEsaurito }
}

function isQuota(e: unknown): boolean {
  return e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22)
}

/** Chiede una sola volta al browser di non cancellare i dati dell'app. */
export async function richiediPersistenza(): Promise<boolean | undefined> {
  try {
    const gia = await db.impostazioni.get('persistenzaRichiesta')
    if (gia) return undefined
    const esito = await navigator.storage?.persist?.()
    await db.impostazioni.put({ chiave: 'persistenzaRichiesta', valore: true })
    return esito
  } catch {
    return undefined
  }
}

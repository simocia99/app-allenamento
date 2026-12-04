import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ESERCIZI } from '../data/esercizi'
import { MUSCOLI, type RegioneId } from '../data/muscoli'
import { ATTREZZI, CATEGORIE, GRUPPI, LIVELLI, NOME_ATTREZZO, NOME_GRUPPO, NOME_LIVELLO } from '../data/etichette'
import MappaCorpo, { NOME_REGIONE } from '../components/MappaCorpo'
import { imgUrl } from '../lib/immagini'
import type { Esercizio } from '../types'

const PAGINA = 60

export function normalizza(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

const indice = new Map<string, string>(ESERCIZI.map((e) => [e.id, normalizza(`${e.nome} ${e.nomeEn}`)]))

function colpisceRegione(e: Esercizio, r: RegioneId): boolean {
  return e.primari.some((m) => MUSCOLI[m]?.regione.includes(r))
}

const chip = (on: boolean) =>
  `min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-semibold ${on ? 'border-orange-400 bg-orange-400 text-zinc-950' : 'border-zinc-700 bg-zinc-900 text-zinc-200'}`
const select = 'block min-h-[44px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-sm text-zinc-100 focus:border-orange-400 focus:outline-none'

function Miniatura({ e }: { e: Esercizio }) {
  const [ko, setKo] = useState(false)
  if (!e.immagini[0] || ko) return <div className="h-14 w-20 shrink-0 rounded-md bg-zinc-800" aria-hidden="true" />
  return <img crossOrigin="anonymous" src={imgUrl(e.immagini[0])} alt="" loading="lazy" onError={() => setKo(true)} className="h-14 w-20 shrink-0 rounded-md bg-white object-cover" />
}

export default function Catalogo() {
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  // parametri URL sconosciuti (link vecchi o modificati a mano) vengono ignorati
  const gruppoUrl = sp.get('gruppo') ?? ''
  const gruppo = GRUPPI.some(([g]) => g === gruppoUrl) ? gruppoUrl : ''
  const attrezzo = sp.get('attrezzo') ?? ''
  const livello = sp.get('livello') ?? ''
  const categoria = sp.get('categoria') ?? ''
  const regioneUrl = sp.get('regione') ?? ''
  const regione: RegioneId | '' = Object.prototype.hasOwnProperty.call(NOME_REGIONE, regioneUrl) ? (regioneUrl as RegioneId) : ''
  const [limite, setLimite] = useState(PAGINA)
  const [mappaAperta, setMappaAperta] = useState(regione !== '')

  /** Aggiorna un filtro nell'URL; gruppo e muscolo sulla mappa si escludono a vicenda. */
  const imposta = (k: string, v: string) => {
    setLimite(PAGINA)
    setSp((prev) => {
      const n = new URLSearchParams(prev)
      if (v) n.set(k, v)
      else n.delete(k)
      if (v && k === 'gruppo') n.delete('regione')
      if (v && k === 'regione') n.delete('gruppo')
      return n
    }, { replace: true })
  }

  const chipRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    chipRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [gruppo])

  const risultati = useMemo(() => {
    const nq = normalizza(q)
    const parole = nq ? nq.split(/\s+/) : []
    return ESERCIZI.filter((e) => {
      if (gruppo && e.gruppo !== gruppo) return false
      if (attrezzo && e.attrezzo !== attrezzo) return false
      if (livello && e.livello !== livello) return false
      if (categoria && e.categoria !== categoria) return false
      if (regione && !colpisceRegione(e, regione)) return false
      if (parole.length) {
        const t = indice.get(e.id)!
        if (!parole.every((p) => t.includes(p))) return false
      }
      return true
    })
  }, [q, gruppo, attrezzo, livello, categoria, regione])

  const filtriAttivi = !!(q || gruppo || attrezzo || livello || categoria || regione)

  return (
    <section className="pb-8">
      <h1 className="text-2xl font-bold text-orange-400">Esercizi</h1>

      <label htmlFor="cerca" className="sr-only">Cerca esercizio</label>
      <input id="cerca" type="search" value={q} onChange={(ev) => imposta('q', ev.target.value)} placeholder="Cerca (es. panca, squat, curl)…"
        className="mt-4 block min-h-[48px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-lg text-zinc-100 placeholder:text-zinc-400 focus:border-orange-400 focus:outline-none" />

      <div ref={chipRef} role="group" aria-label="Gruppo muscolare" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <button type="button" aria-pressed={!gruppo} className={chip(!gruppo)} onClick={() => imposta('gruppo', '')}>Tutti</button>
        {GRUPPI.map(([g, t]) => (
          <button key={g} type="button" aria-pressed={gruppo === g} className={chip(gruppo === g)} onClick={() => imposta('gruppo', gruppo === g ? '' : g)}>{t}</button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div>
          <label htmlFor="f-attrezzo" className="text-xs text-zinc-400">Attrezzo</label>
          <select id="f-attrezzo" className={select} value={attrezzo} onChange={(ev) => imposta('attrezzo', ev.target.value)}>
            <option value="">Tutti</option>
            {ATTREZZI.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-livello" className="text-xs text-zinc-400">Livello</label>
          <select id="f-livello" className={select} value={livello} onChange={(ev) => imposta('livello', ev.target.value)}>
            <option value="">Tutti</option>
            {LIVELLI.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-categoria" className="text-xs text-zinc-400">Tipo</label>
          <select id="f-categoria" className={select} value={categoria} onChange={(ev) => imposta('categoria', ev.target.value)}>
            <option value="">Tutti</option>
            {CATEGORIE.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-900">
        <button type="button" aria-expanded={mappaAperta} onClick={() => setMappaAperta((v) => !v)}
          className="flex min-h-[48px] w-full items-center justify-between px-4 text-left font-semibold text-zinc-100">
          <span>Cerca sulla mappa muscolare{regione && <span className="ml-2 font-normal text-red-400">· {NOME_REGIONE[regione]}</span>}</span>
          <span aria-hidden="true" className="text-zinc-400">{mappaAperta ? '▲' : '▼'}</span>
        </button>
        {mappaAperta && (
          <div className="px-3 pb-4">
            <p className="mb-2 text-sm text-zinc-400">Tocca un muscolo per vedere gli esercizi che lo allenano come primario.</p>
            <MappaCorpo primari={[]} secondari={[]} regioniAttive={regione ? [regione] : []}
              onRegione={(r) => imposta('regione', r === regione ? '' : r)} />
            {regione && (
              <button type="button" onClick={() => imposta('regione', '')}
                className="mt-3 min-h-[44px] w-full rounded-lg border border-zinc-700 text-sm font-semibold text-zinc-200">Rimuovi filtro muscolo</button>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex min-h-[44px] items-center justify-between">
        <p className="text-sm text-zinc-300" role="status">{risultati.length} {risultati.length === 1 ? 'esercizio' : 'esercizi'}</p>
        {filtriAttivi && (
          <button type="button" onClick={() => { setLimite(PAGINA); setSp(new URLSearchParams(), { replace: true }) }}
            className="min-h-[44px] px-2 text-sm font-semibold text-orange-400">Azzera filtri</button>
        )}
      </div>

      {risultati.length === 0 ? (
        <p className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-zinc-300">Nessun esercizio trovato con questi filtri.</p>
      ) : (
        <ul className="mt-2 divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
          {risultati.slice(0, limite).map((e) => (
            <li key={e.id} data-testid="riga-esercizio" data-id={e.id}>
              <Link to={`/esercizio/${encodeURIComponent(e.id)}`} className="flex min-h-[64px] items-center gap-3 px-3 py-2 active:bg-zinc-800">
                <Miniatura e={e} />
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug text-zinc-100">{e.nome}</span>
                  <span className="block text-sm text-zinc-400">{NOME_GRUPPO[e.gruppo]} · {NOME_ATTREZZO[e.attrezzo]} · {NOME_LIVELLO[e.livello]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {risultati.length > limite && (
        <button type="button" onClick={() => setLimite((l) => l + PAGINA)}
          className="mt-4 min-h-[48px] w-full rounded-lg border border-orange-400 font-bold text-orange-400">
          Mostra altri ({risultati.length - limite})
        </button>
      )}
    </section>
  )
}

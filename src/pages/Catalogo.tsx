import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ESERCIZI } from '../data/esercizi'
import { MUSCOLI, type RegioneId } from '../data/muscoli'
import { ATTREZZI, CATEGORIE, GRUPPI, LIVELLI, NOME_ATTREZZO, NOME_GRUPPO, NOME_LIVELLO } from '../data/etichette'
import MappaCorpo, { NOME_REGIONE } from '../components/MappaCorpo'
import { imgUrl } from '../lib/immagini'
import type { Esercizio } from '../types'
import { IconaAvanti, IconaCerca } from '../components/Icone'
import { MiniaturaManichino } from '../components/Manichino'
import { SKILL } from '../data/calisthenics'
import { perId } from '../data/esercizi'

const PAGINA = 60

export function normalizza(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

const indice = new Map<string, string>(ESERCIZI.map((e) => [e.id, normalizza(`${e.nome} ${e.nomeEn}`)]))

function colpisceRegione(e: Esercizio, r: RegioneId): boolean {
  return e.primari.some((m) => MUSCOLI[m]?.regione.includes(r))
}

const chip = (on: boolean) => (on ? 'chip-on' : 'chip-off')
const select = 'campo mt-1 min-h-[44px] rounded-full px-3 text-sm'

function Miniatura({ e }: { e: Esercizio }) {
  const [ko, setKo] = useState(false)
  if (!e.immagini[0] && e.posa) return <MiniaturaManichino posa={e.posa} primari={e.primari} className="h-[60px] w-[76px]" />
  if (!e.immagini[0] || ko) return <div className="h-[60px] w-[76px] shrink-0 rounded-2xl bg-gradient-to-br from-acciaio-300 to-acciaio-500" aria-hidden="true" />
  return (
    <span className="relative isolate h-[60px] w-[76px] shrink-0 overflow-hidden rounded-2xl bg-acciaio-500" aria-hidden="true">
      <img crossOrigin="anonymous" src={imgUrl(e.immagini[0])} alt="" loading="lazy" onError={() => setKo(true)} className="foto-tonata h-full w-full object-cover" /><span className="velo-acciaio" />
    </span>
  )
}

const indiceSkill = Object.values(SKILL).map((s) => ({ s, t: normalizza(`${s.nome} ${s.nomeEn}`) }))

/** Card delle skill (filtro Calisthenics) verso la pagina della skill: seguono la ricerca; niente sezione se nessuna corrisponde. */
function SchedeSkill({ q }: { q: string }) {
  const parole = normalizza(q).split(/\s+/).filter(Boolean)
  const skill = indiceSkill.filter(({ t }) => parole.every((p) => t.includes(p))).map(({ s }) => s)
  if (skill.length === 0) return null
  return (
    <section aria-labelledby="h-skill" className="mt-6">
      <h2 id="h-skill" className="titolo-sezione">Skill da imparare</h2>
      <p className="mt-1 text-sm text-slate-600">Ogni skill ha la sua scala di passi, dal più facile alla forma completa. Scegline al massimo 2 nel profilo.</p>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:gap-3 lg:grid-cols-3 2xl:grid-cols-4">
        {skill.map((s) => {
          // figura: l'ultimo passo disegnato (la verticale finisce con un esercizio che ha solo foto)
          const finale = [...s.passi].reverse().map((p) => perId.get(p.esercizioId)).find((e) => e?.posa)
          return (
            <li key={s.id}>
              <Link to={`/skill/${s.id}`} className="vetro solleva flex min-h-[76px] items-center gap-3 rounded-[24px] p-2 pr-4 hover:bg-white/80 active:bg-white/80 md:h-full">
                {finale?.posa
                  ? <MiniaturaManichino posa={finale.posa} primari={finale.primari} className="h-[60px] w-[76px]" />
                  : <span aria-hidden="true" className="h-[60px] w-[76px] shrink-0 rounded-2xl bg-acciaio-200" />}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug text-slate-900">{s.nome}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{s.passi.length} passi · {s.livelloMinimo === 'principiante' ? 'per tutti' : `da ${NOME_LIVELLO[s.livelloMinimo].toLowerCase()}`}</span>
                </span>
                <span aria-hidden="true" className="text-slate-500"><IconaAvanti size={18} /></span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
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
  const cali = sp.get('cali') === '1'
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

  /** "Tutti": nessun gruppo e niente filtro Calisthenics. */
  const tutti = () => {
    setLimite(PAGINA)
    setSp((prev) => { const n = new URLSearchParams(prev); n.delete('gruppo'); n.delete('cali'); return n }, { replace: true })
  }

  const chipRef = useRef<HTMLDivElement>(null)
  const cercaRef = useRef<HTMLInputElement>(null)
  const loc = useLocation()
  const navTo = useNavigate()
  // dalla Home ("Cerca esercizi"): il campo di ricerca prende subito il fuoco, una volta sola.
  // Lo stato viene poi tolto (replace) così indietro/ricarica non rimettono il fuoco né riaprono la tastiera.
  useEffect(() => {
    if (!(loc.state as { cerca?: boolean } | null)?.cerca) return
    cercaRef.current?.focus()
    navTo({ pathname: loc.pathname, search: loc.search }, { replace: true, state: null })
  }, [loc.state, loc.pathname, loc.search, navTo])
  useEffect(() => {
    chipRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [gruppo])

  const risultati = useMemo(() => {
    const nq = normalizza(q)
    const parole = nq ? nq.split(/\s+/) : []
    return ESERCIZI.filter((e) => {
      if (cali && !e.calisthenics) return false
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
  }, [q, cali, gruppo, attrezzo, livello, categoria, regione])

  const filtriAttivi = !!(q || cali || gruppo || attrezzo || livello || categoria || regione)

  return (
    <section className="pb-8">
      <h1 className="titolo-pagina">Trova il tuo <b>esercizio</b></h1>
      <p className="mt-2 testo-2">{ESERCIZI.length} esercizi con immagini, muscoli e biomeccanica.</p>

      <label htmlFor="cerca" className="sr-only">Cerca esercizio</label>
      <div className="relative mt-5 lg:max-w-2xl">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"><IconaCerca size={20} /></span>
        <input ref={cercaRef} id="cerca" type="search" value={q} onChange={(ev) => imposta('q', ev.target.value)} placeholder="Cerca (es. panca, squat, curl)…"
          className="campo min-h-[54px] rounded-full pl-12 text-[17px]" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" aria-pressed={cali} className={chip(cali)} onClick={() => imposta('cali', cali ? '' : '1')}>Calisthenics</button>
        <span className="text-sm text-slate-600">Sbarra, parallele, anelli e corpo libero, con le skill da imparare</span>
      </div>

      <div ref={chipRef} role="group" aria-label="Gruppo muscolare" className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        <button type="button" aria-pressed={!gruppo && !cali} className={chip(!gruppo && !cali)} onClick={tutti}>Tutti</button>
        {GRUPPI.map(([g, t]) => (
          <button key={g} type="button" aria-pressed={gruppo === g} className={chip(gruppo === g)} onClick={() => imposta('gruppo', gruppo === g ? '' : g)}>{t}</button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 lg:max-w-2xl">
        <div>
          <label htmlFor="f-attrezzo" className="pl-3 text-xs font-medium text-slate-600">Attrezzo</label>
          <select id="f-attrezzo" className={select} value={attrezzo} onChange={(ev) => imposta('attrezzo', ev.target.value)}>
            <option value="">Tutti</option>
            {ATTREZZI.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-livello" className="pl-3 text-xs font-medium text-slate-600">Livello</label>
          <select id="f-livello" className={select} value={livello} onChange={(ev) => imposta('livello', ev.target.value)}>
            <option value="">Tutti</option>
            {LIVELLI.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-categoria" className="pl-3 text-xs font-medium text-slate-600">Tipo</label>
          <select id="f-categoria" className={select} value={categoria} onChange={(ev) => imposta('categoria', ev.target.value)}>
            <option value="">Tutti</option>
            {CATEGORIE.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="vetro mt-4 overflow-hidden rounded-[26px]">
        <button type="button" aria-expanded={mappaAperta} onClick={() => setMappaAperta((v) => !v)}
          className="flex min-h-[56px] w-full items-center justify-between rounded-[26px] px-5 text-left font-medium text-slate-900 transition-colors hover:bg-white/40">
          <span>Cerca sulla mappa muscolare{regione && <span className="ml-2 font-normal text-red-700">· {NOME_REGIONE[regione]}</span>}</span>
          <span aria-hidden="true" className={`text-slate-600 transition-transform ${mappaAperta ? '-rotate-90' : 'rotate-90'}`}><IconaAvanti size={18} /></span>
        </button>
        {mappaAperta && (
          <div className="px-4 pb-5 md:mx-auto md:max-w-xl">
            <p className="mb-2 text-sm text-slate-600">Tocca un muscolo per vedere gli esercizi che lo allenano come primario.</p>
            <MappaCorpo primari={[]} secondari={[]} regioniAttive={regione ? [regione] : []}
              onRegione={(r) => imposta('regione', r === regione ? '' : r)} />
            {regione && (
              <button type="button" onClick={() => imposta('regione', '')}
                className="btn-secondario mt-3 w-full text-sm">Rimuovi filtro muscolo</button>
            )}
          </div>
        )}
      </div>

      {/* le skill non hanno un gruppo muscolare: con un gruppo o un muscolo scelto restano solo gli esercizi */}
      {cali && !gruppo && !regione && <SchedeSkill q={q} />}

      <div className="mt-4 flex min-h-[44px] items-center justify-between">
        <p className="pl-1 text-sm text-slate-600" role="status">{risultati.length} {risultati.length === 1 ? 'esercizio' : 'esercizi'}</p>
        {filtriAttivi && (
          <button type="button" onClick={() => { setLimite(PAGINA); setSp(new URLSearchParams(), { replace: true }) }}
            className="btn-testo px-2 text-sm">Azzera filtri</button>
        )}
      </div>

      {risultati.length === 0 ? (
        <p className="card mt-3 text-slate-700">Nessun esercizio trovato con questi filtri. Prova a togliere un filtro o a cercare in inglese.</p>
      ) : (
        <ul className="mt-1 space-y-2 md:grid md:grid-cols-2 md:gap-3 md:space-y-0 lg:grid-cols-3 2xl:grid-cols-4">
          {risultati.slice(0, limite).map((e) => (
            <li key={e.id} data-testid="riga-esercizio" data-id={e.id}>
              <Link to={`/esercizio/${encodeURIComponent(e.id)}`} className="vetro solleva flex min-h-[76px] items-center gap-3 rounded-[24px] p-2 pr-4 hover:bg-white/80 active:bg-white/80 md:h-full">
                <Miniatura e={e} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug text-slate-900">{e.nome}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{NOME_GRUPPO[e.gruppo]} · {NOME_ATTREZZO[e.attrezzo]} · {NOME_LIVELLO[e.livello]}</span>
                </span>
                <span aria-hidden="true" className="text-slate-500"><IconaAvanti size={18} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {risultati.length > limite && (
        <button type="button" onClick={() => setLimite((l) => l + PAGINA)}
          className="btn-secondario mt-4 w-full md:mx-auto md:flex md:w-fit md:px-8">
          Mostra altri ({risultati.length - limite})
        </button>
      )}
    </section>
  )
}

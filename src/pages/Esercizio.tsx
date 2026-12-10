import { useEffect, useMemo, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ESERCIZI, perId } from '../data/esercizi'
import { MUSCOLI } from '../data/muscoli'
import { BIO_GRUPPI, BIO_PATTERN } from '../data/biomeccanica.it'
import { NOME_ATTREZZO, NOME_CATEGORIA, NOME_GRUPPO, NOME_LIVELLO } from '../data/etichette'
import MappaCorpo from '../components/MappaCorpo'
import AnimazioneEsercizio from '../components/AnimazioneEsercizio'
import { MiniaturaManichino } from '../components/Manichino'
import { alternative } from '../lib/generatore'
import { db } from '../lib/db'
import { imgUrl } from '../lib/immagini'
import type { Profilo } from '../types'
import { IconaIndietro } from '../components/Icone'

/** Profilo neutro per le alternative quando l'utente non ha ancora compilato il proprio. */
const PROFILO_NEUTRO: Profilo = {
  sesso: 'M', eta: 30, altezzaCm: 175, pesoKg: 75, obiettivo: 'ricomposizione', esperienza: 'avanzato',
  giorni: 3, durataMin: 60, dotazione: ['palestra', 'manubri', 'corpo_libero', 'elastici', 'kettlebell'], infortuni: [], attivita: 'moderato',
}

function Card({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <section className="card mt-4">
      <h2 className="titolo-sezione">{titolo}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return <li className="vetro rounded-full px-3.5 py-1.5 text-sm text-slate-700">{children}</li>
}

function Muscolo({ id, tipo }: { id: string; tipo: 'primario' | 'secondario' }) {
  const m = MUSCOLI[id]
  return (
    <li className="flex gap-3 py-2">
      <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${tipo === 'primario' ? 'bg-red-600' : 'bg-amber-500'}`} aria-hidden="true" />
      <span>
        <span className="font-medium text-slate-900">{m?.it ?? id}</span>
        <span className="ml-2 text-xs text-slate-600">{tipo}</span>
        {m && <span className="block text-sm text-slate-600">{m.anatomici.join(', ')}</span>}
      </span>
    </li>
  )
}

export default function Esercizio() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const loc = useLocation()
  const e = perId.get(id)
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)

  useEffect(() => { window.scrollTo?.(0, 0) }, [id])

  const alt = useMemo(() => {
    if (!e || profilo === null) return null
    return alternative(e, profilo ?? PROFILO_NEUTRO, ESERCIZI)
  }, [e, profilo])

  const indietro = loc.key !== 'default'
    ? <button type="button" onClick={() => nav(-1)} className="btn-secondario min-h-[44px] pl-3 pr-4 text-sm"><IconaIndietro size={18} />Indietro</button>
    : <Link to="/esercizi" className="btn-secondario min-h-[44px] pl-3 pr-4 text-sm"><IconaIndietro size={18} />Esercizi</Link>

  if (!e) {
    return (
      <section>
        {indietro}
        <h1 className="titolo-pagina mt-5">Esercizio <b>non trovato</b></h1>
        <p className="mt-3 testo-2">Questo esercizio non è presente nel catalogo. Forse il link è vecchio o incompleto.</p>
        <Link to="/esercizi" className="btn-primario mt-5">Vai al catalogo</Link>
      </section>
    )
  }

  const pat = BIO_PATTERN[e.pattern]
  const gr = BIO_GRUPPI[e.gruppo]

  return (
    <article className="pb-8">
      {indietro}
      {/* ≥1024px: immagine e muscoli a sinistra, testo a destra (l'ordine del DOM resta quello del telefono) */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
      <div className="lg:col-start-2 lg:row-start-1">
        <h1 className="mt-4 text-[30px] font-light leading-[1.12] tracking-tight text-slate-900 lg:text-[36px]">{e.nome}</h1>
        <p className="mt-1 text-sm text-slate-600" lang="en">{e.nomeEn}</p>
      </div>

      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
      <div className="mt-4"><AnimazioneEsercizio immagini={e.immagini} nome={e.nome} posa={e.posa} muscoli={{ primari: e.primari, secondari: e.secondari }} /></div>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Caratteristiche">
        <Chip>{NOME_GRUPPO[e.gruppo]}</Chip>
        <Chip>{NOME_ATTREZZO[e.attrezzo]}</Chip>
        <Chip>{NOME_LIVELLO[e.livello]}</Chip>
        <Chip>{e.multiarticolare ? 'Multiarticolare' : 'Monoarticolare'}</Chip>
        <Chip>{NOME_CATEGORIA[e.categoria] ?? e.categoria}</Chip>
      </ul>

      <Card titolo="Muscoli coinvolti">
        <MappaCorpo primari={e.primari} secondari={e.secondari} />
        <ul className="elenco mt-3">
          {e.primari.map((m) => <Muscolo key={'p' + m} id={m} tipo="primario" />)}
          {e.secondari.filter((m) => !e.primari.includes(m)).map((m) => <Muscolo key={'s' + m} id={m} tipo="secondario" />)}
        </ul>
      </Card>
      </div>

      <div className="lg:col-start-2 lg:row-start-2">

      {e.istruzioni.length > 0 && (
        <Card titolo="Come si esegue">
          <ol className="space-y-3">
            {e.istruzioni.map((t, i) => (
              <li key={i} className="flex gap-3 text-slate-800">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-notte-800 text-sm font-medium text-white">{i + 1}</span>
                <span className="leading-relaxed">{t}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {((e.errori?.length ?? 0) > 0 || (e.sicurezza?.length ?? 0) > 0) && (
        <Card titolo="Errori e sicurezza">
          {(e.errori?.length ?? 0) > 0 && (
            <>
              <h3 className="font-medium text-slate-900">Errori da evitare</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">{e.errori!.map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          )}
          {(e.sicurezza?.length ?? 0) > 0 && (
            <>
              <h3 className={`${(e.errori?.length ?? 0) > 0 ? 'mt-5 ' : ''}font-medium text-slate-900`}>Per allenarti in sicurezza</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">{e.sicurezza!.map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          )}
        </Card>
      )}

      <Card titolo="Biomeccanica">
        <p className="text-slate-800">{pat.descrizione}</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div><dt className="font-medium text-slate-600">Articolazioni</dt><dd className="text-slate-800">{pat.articolazioni.join(' · ')}</dd></div>
          <div><dt className="font-medium text-slate-600">Piano di movimento</dt><dd className="text-slate-800">{pat.piano}</dd></div>
        </dl>
        {pat.errori.length > 0 && (
          <>
            <h3 className="mt-5 font-medium text-slate-900">Errori comuni</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">{pat.errori.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        {pat.sicurezza.length > 0 && (
          <>
            <h3 className="mt-5 font-medium text-slate-900">Sicurezza</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">{pat.sicurezza.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        <h3 className="mt-5 font-medium text-slate-900">Muscoli del distretto: {NOME_GRUPPO[e.gruppo].toLowerCase()}</h3>
        <ul className="elenco mt-1 text-sm">
          {gr.muscoli.map((m) => (
            <li key={m.nome} className="py-2">
              <span className="font-medium text-slate-900">{m.nome}</span>
              <span className="text-slate-600"> — {m.articolazione}</span>
              <span className="block text-slate-700">{m.azione}</span>
            </li>
          ))}
        </ul>
        {gr.note && <p className="mt-2 text-sm italic text-slate-600">{gr.note}</p>}
      </Card>

      <Card titolo="Alternative">
        <p className="text-sm text-slate-600">
          {profilo ? 'Scelte in base al tuo profilo (attrezzatura, esperienza, infortuni).' : 'Nessun profilo salvato: alternative con tutta l’attrezzatura e livello avanzato.'}
        </p>
        {alt === null ? null : alt.length === 0 ? (
          <p className="mt-2 text-slate-700">Nessuna alternativa adatta trovata.</p>
        ) : (
          <ul className="elenco mt-2">
            {alt.map((a) => (
              <li key={a.id}>
                <Link to={`/esercizio/${encodeURIComponent(a.id)}`} className="-mx-2 flex min-h-[56px] items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-white/60">
                  {a.immagini[0]
                    ? <span className="relative isolate h-12 w-16 shrink-0 overflow-hidden rounded-2xl bg-acciaio-500"><img crossOrigin="anonymous" src={imgUrl(a.immagini[0])} alt="" loading="lazy" className="foto-tonata h-full w-full object-cover" /><span className="velo-acciaio" /></span>
                    : a.posa ? <MiniaturaManichino posa={a.posa} primari={a.primari} className="h-12 w-16" />
                    : <span className="h-12 w-16 shrink-0 rounded-2xl bg-acciaio-300" aria-hidden="true" />}
                  <span>
                    <span className="block font-medium text-slate-900">{a.nome}</span>
                    <span className="block text-sm text-slate-600">{NOME_ATTREZZO[a.attrezzo]} · {NOME_LIVELLO[a.livello]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      </div>
      </div>

      <footer className="mt-6 px-1 text-xs leading-relaxed text-slate-600">
        Fonti: free-exercise-db (pubblico dominio); biomeccanica rielaborata da Prometheus – Anatomia generale e apparato locomotore. <Link to="/fonti" className="font-medium text-acciaio-700 underline">Tutte le fonti</Link>
      </footer>
    </article>
  )
}

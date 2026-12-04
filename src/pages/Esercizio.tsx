import { useEffect, useMemo, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ESERCIZI, perId } from '../data/esercizi'
import { MUSCOLI } from '../data/muscoli'
import { BIO_GRUPPI, BIO_PATTERN } from '../data/biomeccanica.it'
import { NOME_ATTREZZO, NOME_CATEGORIA, NOME_GRUPPO, NOME_LIVELLO } from '../data/etichette'
import MappaCorpo from '../components/MappaCorpo'
import AnimazioneEsercizio from '../components/AnimazioneEsercizio'
import { alternative } from '../lib/generatore'
import { db } from '../lib/db'
import { imgUrl } from '../lib/immagini'
import type { Profilo } from '../types'

/** Profilo neutro per le alternative quando l'utente non ha ancora compilato il proprio. */
const PROFILO_NEUTRO: Profilo = {
  sesso: 'M', eta: 30, altezzaCm: 175, pesoKg: 75, obiettivo: 'ricomposizione', esperienza: 'avanzato',
  giorni: 3, durataMin: 60, dotazione: ['palestra', 'manubri', 'corpo_libero', 'elastici', 'kettlebell'], infortuni: [], attivita: 'moderato',
}

function Card({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <section className="mt-5 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <h2 className="text-lg font-bold text-orange-400">{titolo}</h2>
      <div className="mt-2">{children}</div>
    </section>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return <li className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-sm text-zinc-200">{children}</li>
}

function Muscolo({ id, tipo }: { id: string; tipo: 'primario' | 'secondario' }) {
  const m = MUSCOLI[id]
  return (
    <li className="flex gap-3 py-2">
      <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-sm ${tipo === 'primario' ? 'bg-red-500' : 'bg-orange-400'}`} aria-hidden="true" />
      <span>
        <span className="font-semibold text-zinc-100">{m?.it ?? id}</span>
        <span className="ml-2 text-xs uppercase tracking-wide text-zinc-400">{tipo}</span>
        {m && <span className="block text-sm text-zinc-400">{m.anatomici.join(', ')}</span>}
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
    ? <button type="button" onClick={() => nav(-1)} className="min-h-[44px] pr-3 font-semibold text-orange-400">← Indietro</button>
    : <Link to="/" className="inline-flex min-h-[44px] items-center pr-3 font-semibold text-orange-400">← Catalogo</Link>

  if (!e) {
    return (
      <section>
        {indietro}
        <h1 className="mt-2 text-2xl font-bold text-orange-400">Esercizio non trovato</h1>
        <p className="mt-2 text-zinc-300">Questo esercizio non è presente nel catalogo. Forse il link è vecchio o incompleto.</p>
        <Link to="/" className="mt-4 inline-flex min-h-[48px] items-center rounded-lg bg-orange-400 px-4 font-bold text-zinc-950">Vai al catalogo</Link>
      </section>
    )
  }

  const pat = BIO_PATTERN[e.pattern]
  const gr = BIO_GRUPPI[e.gruppo]

  return (
    <article className="pb-8">
      {indietro}
      <h1 className="mt-1 text-2xl font-bold leading-tight text-zinc-50">{e.nome}</h1>
      <p className="text-sm text-zinc-400" lang="en">{e.nomeEn}</p>

      <div className="mt-4"><AnimazioneEsercizio immagini={e.immagini} nome={e.nome} /></div>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Caratteristiche">
        <Chip>{NOME_GRUPPO[e.gruppo]}</Chip>
        <Chip>{NOME_ATTREZZO[e.attrezzo]}</Chip>
        <Chip>{NOME_LIVELLO[e.livello]}</Chip>
        <Chip>{e.multiarticolare ? 'Multiarticolare' : 'Monoarticolare'}</Chip>
        <Chip>{NOME_CATEGORIA[e.categoria] ?? e.categoria}</Chip>
      </ul>

      <Card titolo="Muscoli coinvolti">
        <MappaCorpo primari={e.primari} secondari={e.secondari} />
        <ul className="mt-3 divide-y divide-zinc-800">
          {e.primari.map((m) => <Muscolo key={'p' + m} id={m} tipo="primario" />)}
          {e.secondari.filter((m) => !e.primari.includes(m)).map((m) => <Muscolo key={'s' + m} id={m} tipo="secondario" />)}
        </ul>
      </Card>

      {e.istruzioni.length > 0 && (
        <Card titolo="Come si esegue">
          <ol className="space-y-3">
            {e.istruzioni.map((t, i) => (
              <li key={i} className="flex gap-3 text-zinc-200">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-orange-400">{i + 1}</span>
                <span className="leading-relaxed">{t}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card titolo="Biomeccanica">
        <p className="text-zinc-200">{pat.descrizione}</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div><dt className="font-semibold text-zinc-400">Articolazioni</dt><dd className="text-zinc-200">{pat.articolazioni.join(' · ')}</dd></div>
          <div><dt className="font-semibold text-zinc-400">Piano di movimento</dt><dd className="text-zinc-200">{pat.piano}</dd></div>
        </dl>
        {pat.errori.length > 0 && (
          <>
            <h3 className="mt-4 font-semibold text-zinc-100">Errori comuni</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-zinc-300">{pat.errori.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        {pat.sicurezza.length > 0 && (
          <>
            <h3 className="mt-4 font-semibold text-zinc-100">Sicurezza</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-zinc-300">{pat.sicurezza.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        <h3 className="mt-4 font-semibold text-zinc-100">Muscoli del distretto: {NOME_GRUPPO[e.gruppo].toLowerCase()}</h3>
        <ul className="mt-1 divide-y divide-zinc-800 text-sm">
          {gr.muscoli.map((m) => (
            <li key={m.nome} className="py-2">
              <span className="font-semibold text-zinc-100">{m.nome}</span>
              <span className="text-zinc-400"> — {m.articolazione}</span>
              <span className="block text-zinc-300">{m.azione}</span>
            </li>
          ))}
        </ul>
        {gr.note && <p className="mt-2 text-sm italic text-zinc-400">{gr.note}</p>}
      </Card>

      <Card titolo="Alternative">
        <p className="text-sm text-zinc-400">
          {profilo ? 'Scelte in base al tuo profilo (attrezzatura, esperienza, infortuni).' : 'Nessun profilo salvato: alternative con tutta l’attrezzatura e livello avanzato.'}
        </p>
        {alt === null ? null : alt.length === 0 ? (
          <p className="mt-2 text-zinc-300">Nessuna alternativa adatta trovata.</p>
        ) : (
          <ul className="mt-2 divide-y divide-zinc-800">
            {alt.map((a) => (
              <li key={a.id}>
                <Link to={`/esercizio/${encodeURIComponent(a.id)}`} className="flex min-h-[56px] items-center gap-3 py-2">
                  {a.immagini[0]
                    ? <img crossOrigin="anonymous" src={imgUrl(a.immagini[0])} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-md bg-white object-cover" />
                    : <span className="h-12 w-16 shrink-0 rounded-md bg-zinc-800" aria-hidden="true" />}
                  <span>
                    <span className="block font-semibold text-zinc-100">{a.nome}</span>
                    <span className="block text-sm text-zinc-400">{NOME_ATTREZZO[a.attrezzo]} · {NOME_LIVELLO[a.livello]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <footer className="mt-6 text-xs leading-relaxed text-zinc-400">
        Fonti: free-exercise-db (pubblico dominio); biomeccanica rielaborata da Prometheus – Anatomia generale e apparato locomotore. <Link to="/fonti" className="underline">Tutte le fonti</Link>
      </footer>
    </article>
  )
}

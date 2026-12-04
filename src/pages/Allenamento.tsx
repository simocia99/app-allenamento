import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type SedutaLog, type SerieLog } from '../lib/db'
import type { Piano, Prescrizione } from '../lib/generatore'
import { perId } from '../data/esercizi'
import { posizione, prescrizioneSettimana, prossimoCarico } from '../lib/progressione'
import { riconciliaRighe, riscaldamento, seduteCompletate, ultimoStorico } from '../lib/sessione'
import AnimazioneEsercizio from '../components/AnimazioneEsercizio'
import TimerRecupero, { preparaAudio } from '../components/TimerRecupero'
import { formatPrescrizione, inSecondi } from '../lib/prescrizione'
import { parseDecimale } from '../lib/numeri'

interface Riga { kg: number; rip: number; rir: number; fatta: boolean }
type Righe = Record<string, Riga[]>

const btn = 'min-h-[48px] rounded-lg px-4 text-base font-bold'
const primario = `${btn} bg-orange-400 text-zinc-950`
const secondario = `${btn} border border-zinc-600 bg-zinc-800 text-zinc-100`
const passo = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-zinc-600 bg-zinc-800 text-2xl font-bold text-zinc-100'

const fmtKg = (n: number) => String(n).replace('.', ',')

function Numero({ valore, onChange, passoStep, etichetta, decimale, min = 0 }: { valore: number; onChange: (n: number) => void; passoStep: number; etichetta: string; decimale?: boolean; min?: number }) {
  const [txt, setTxt] = useState(fmtKg(valore))
  const ultimo = useRef(valore)
  useEffect(() => { if (valore !== ultimo.current) { ultimo.current = valore; setTxt(fmtKg(valore)) } }, [valore])
  const imposta = (n: number) => { const v = Math.max(min, Math.round(n * 100) / 100); ultimo.current = v; setTxt(fmtKg(v)); onChange(v) }
  return (
    <div className="flex items-center gap-1" role="group" aria-label={etichetta}>
      <button type="button" className={passo} aria-label={`${etichetta} meno`} onClick={() => imposta(valore - passoStep)}>−</button>
      <input type="text" inputMode={decimale ? 'decimal' : 'numeric'} aria-label={etichetta} value={txt}
        onChange={(e) => {
          setTxt(e.target.value)
          const n = parseDecimale(e.target.value)
          if (n !== null && n >= min) { ultimo.current = n; onChange(n) }
        }}
        onBlur={() => setTxt(fmtKg(valore))}
        className="h-12 w-16 min-w-0 rounded-lg border border-zinc-600 bg-zinc-950 text-center text-xl font-bold text-zinc-100 focus:border-orange-400 focus:outline-none" />
      <button type="button" className={passo} aria-label={`${etichetta} più`} onClick={() => imposta(valore + passoStep)}>+</button>
    </div>
  )
}

function righePrescrizione(pr: Prescrizione, settimana: number, storico: SedutaLog[], salvate: SerieLog[]): Riga[] {
  const p = prescrizioneSettimana(pr, settimana)
  const e = perId.get(pr.esercizioId)
  const sug = prossimoCarico(ultimoStorico(storico, pr.esercizioId), p, e).kg
  const fatte = salvate.filter((s) => s.esercizioId === pr.esercizioId)
  return Array.from({ length: Math.max(p.serie, fatte.length) }, (_, i) =>
    fatte[i] ? { kg: fatte[i].kg, rip: fatte[i].rip, rir: fatte[i].rir, fatta: true } : { kg: sug, rip: p.ripMax, rir: p.rir, fatta: false })
}

function costruisciRighe(piano: Piano, indice: number, settimana: number, storico: SedutaLog[], salvate: SerieLog[]): Righe {
  const out: Righe = {}
  for (const pr of piano.sedute[indice].esercizi) out[pr.esercizioId] = righePrescrizione(pr, settimana, storico, salvate)
  return out
}

function Sessione({ piano, storico, inCorso, settimana, indice, deload }: { piano: Piano; storico: SedutaLog[]; inCorso?: SedutaLog; settimana: number; indice: number; deload: boolean }) {
  const tpl = piano.sedute[indice]
  const [idSeduta] = useState(() => inCorso?.id ?? crypto.randomUUID())
  const [dataInizio] = useState(() => inCorso?.data ?? new Date().toISOString())
  const [righeStato, setRighe] = useState<Righe>(() => costruisciRighe(piano, indice, settimana, storico, inCorso?.serie ?? []))
  const [corrente, setCorrente] = useState(0)
  const [timer, setTimer] = useState<{ sec: number; k: number } | null>(null)
  const [cardioFatto, setCardioFatto] = useState(inCorso?.cardioFatto ?? false)
  const [conferma, setConferma] = useState(false)
  const [finito, setFinito] = useState(false)
  const [abbandonato, setAbbandonato] = useState(false)
  const [erroreSalva, setErroreSalva] = useState(false)

  const prs = tpl.esercizi
  // Il piano è live: se in Scheda si sostituisce un esercizio senza serie, le righe si riallineano alle prescrizioni correnti.
  const righe = useMemo(
    () => riconciliaRighe(righeStato, prs, (p) => righePrescrizione(p, settimana, storico, [])),
    [righeStato, prs, settimana, storico],
  )
  const nEs = prs.length
  const sulCardio = corrente >= nEs
  const pr: Prescrizione | undefined = prs[corrente]
  const prSett = useMemo(() => (pr ? prescrizioneSettimana(pr, settimana) : undefined), [pr, settimana])
  const esercizio = pr ? perId.get(pr.esercizioId) : undefined
  const sec = pr ? inSecondi(pr.esercizioId) : false
  const sug = useMemo(() => (pr && prSett ? prossimoCarico(ultimoStorico(storico, pr.esercizioId), prSett, esercizio) : undefined), [pr, prSett, esercizio, storico])

  const appiattisci = (r: Righe): SerieLog[] =>
    Object.entries(r).flatMap(([esercizioId, rs]) => (rs ?? []).filter((x) => x.fatta).map((x) => ({ esercizioId, kg: x.kg, rip: x.rip, rir: x.rir })))
  const salva = (r: Righe, completata: boolean) =>
    db.sedute.put({ id: idSeduta, pianoId: piano.id, data: completata ? new Date().toISOString() : dataInizio, settimana, indiceSeduta: indice, serie: appiattisci(r), completata, cardioFatto })
  /** Salvataggio in background durante la seduta: un errore mostra il banner invece di perdersi. */
  const salvaInCorso = (r: Righe) => {
    salva(r, false).then(() => setErroreSalva(false), () => setErroreSalva(true))
  }

  const pianificate = prs.reduce((n, p) => n + (righe[p.esercizioId]?.length ?? 0), 0)
  const fatte = appiattisci(righe).length

  function aggiorna(id: string, i: number, patch: Partial<Riga>) {
    setRighe((r) => ({ ...r, [id]: (r[id] ?? righe[id] ?? []).map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
  }
  function serieFatta(i: number) {
    if (!pr || !prSett) return
    preparaAudio()
    const nuove: Righe = { ...righe, [pr.esercizioId]: (righe[pr.esercizioId] ?? []).map((x, k) => {
      if (k === i) return { ...x, fatta: true }
      if (k > i && !x.fatta) return { ...x, kg: righe[pr.esercizioId]?.[i]?.kg ?? x.kg } // le serie successive ereditano il carico
      return x
    }) }
    setRighe(nuove)
    salvaInCorso(nuove)
    setTimer({ sec: prSett.recuperoSec, k: Date.now() })
  }
  function annulla(i: number) {
    if (!pr) return
    const nuove: Righe = { ...righe, [pr.esercizioId]: (righe[pr.esercizioId] ?? []).map((x, k) => (k === i ? { ...x, fatta: false } : x)) }
    setRighe(nuove)
    salvaInCorso(nuove)
  }
  async function termina() {
    if (fatte === 0) return
    try {
      await salva(righe, true)
      await db.sedute.where('pianoId').equals(piano.id).filter((l) => !l.completata && l.id !== idSeduta).delete()
    } catch { setErroreSalva(true); setConferma(false); return }
    setErroreSalva(false); setTimer(null); setConferma(false); setFinito(true)
  }

  async function abbandona() {
    try {
      await db.sedute.where('pianoId').equals(piano.id).filter((l) => !l.completata).delete()
    } catch { setErroreSalva(true); setConferma(false); return }
    setTimer(null); setConferma(false); setAbbandonato(true)
  }

  if (abbandonato) {
    return (
      <section>
        <h1 className="text-2xl font-bold text-orange-400">Allenamento abbandonato</h1>
        <p className="mt-3 text-zinc-100">Nessuna serie salvata: la scheda resta alla stessa seduta.</p>
        <Link to="/scheda" className={`${primario} mt-4 flex items-center justify-center`}>Torna alla scheda</Link>
      </section>
    )
  }

  if (finito) {
    return (
      <section>
        <h1 className="text-2xl font-bold text-orange-400">Allenamento completato</h1>
        <p className="mt-3 text-lg text-zinc-100">Ottimo lavoro! Hai registrato {fatte} serie.</p>
        <Link to="/scheda" className={`${primario} mt-4 flex items-center justify-center`}>Torna alla scheda</Link>
      </section>
    )
  }

  const righeCorr = pr ? (righe[pr.esercizioId] ?? []) : []
  const prossimaDaFare = righeCorr.findIndex((x) => !x.fatta)
  const warm = corrente === 0 && pr && righeCorr.length > 0 && !sec ? riscaldamento(righeCorr[0].kg || sug?.kg || 0) : []

  return (
    <section className="pb-40">
      <h1 className="text-2xl font-bold text-orange-400">{tpl.nome}</h1>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-zinc-100">
        Settimana {settimana} · Giorno {indice + 1}
        {deload && <span className="rounded-full bg-sky-300 px-3 py-1 text-sm font-bold text-zinc-950">Settimana di scarico</span>}
      </p>
      {erroreSalva && <p role="alert" className="mt-3 rounded-lg border border-red-500 bg-red-950 p-3 font-semibold text-red-200">Salvataggio non riuscito: riprova</p>}

      <ol className="mt-3 flex flex-wrap gap-2" aria-label="Esercizi della seduta">
        {prs.map((p, i) => {
          const tutte = (righe[p.esercizioId] ?? []).every((x) => x.fatta)
          return (
            <li key={p.esercizioId}>
              <button type="button" onClick={() => setCorrente(i)} aria-current={i === corrente ? 'step' : undefined} aria-label={`Esercizio ${i + 1}: ${perId.get(p.esercizioId)?.nome ?? p.esercizioId}${tutte ? ' (completato)' : ''}`}
                className={`h-12 w-12 rounded-lg border text-lg font-bold ${i === corrente ? 'border-orange-400 bg-orange-400 text-zinc-950' : tutte ? 'border-green-500 bg-green-950 text-green-300' : 'border-zinc-700 bg-zinc-900 text-zinc-200'}`}>{tutte ? '✓' : i + 1}</button>
            </li>
          )
        })}
        {tpl.cardio && (
          <li><button type="button" onClick={() => setCorrente(nEs)} aria-label="Cardio" aria-current={sulCardio ? 'step' : undefined}
            className={`h-12 rounded-lg border px-3 text-base font-bold ${sulCardio ? 'border-orange-400 bg-orange-400 text-zinc-950' : cardioFatto ? 'border-green-500 bg-green-950 text-green-300' : 'border-zinc-700 bg-zinc-900 text-zinc-200'}`}>Cardio</button></li>
        )}
      </ol>

      {!sulCardio && pr && prSett && (
        <div className="mt-4">
          <h2 className="text-xl font-bold text-zinc-100"><Link to={`/esercizio/${pr.esercizioId}`} className="underline decoration-zinc-600">{esercizio?.nome ?? pr.esercizioId}</Link></h2>
          <div className="mx-auto mt-2 max-w-xs"><AnimazioneEsercizio immagini={esercizio?.immagini ?? []} nome={esercizio?.nome} /></div>
          <p className="mt-2 text-lg text-zinc-100">{formatPrescrizione(prSett, sec)}</p>
          {prSett.nota && <p className="text-sm text-zinc-300">{prSett.nota}</p>}
          {sug && <p className="mt-2 rounded-lg bg-zinc-900 p-3 text-zinc-200">{sug.kg > 0 ? <strong className="text-orange-400">Carico suggerito: {fmtKg(sug.kg)} kg. </strong> : null}{sug.motivo}</p>}

          {warm.length > 0 && (
            <div className="mt-3 rounded-lg border border-zinc-700 p-3">
              <p className="font-bold text-zinc-100">Riscaldamento</p>
              <ul className="text-zinc-300">
                {warm.map((w, k) => <li key={k}>{w.kg === 0 ? `${w.rip} ripetizioni a vuoto / a corpo libero` : `${fmtKg(w.kg)} kg × ${w.rip}`}</li>)}
              </ul>
            </div>
          )}

          <ul className="mt-4 space-y-3">
            {righeCorr.map((r, i) => (
              <li key={i} className={`rounded-xl border p-3 ${r.fatta ? 'border-green-600 bg-green-950/40' : i === prossimaDaFare ? 'border-orange-400 bg-zinc-900' : 'border-zinc-800 bg-zinc-900'}`}>
                <p className="font-bold text-zinc-100">Serie {i + 1}</p>
                {r.fatta ? (
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="text-lg text-green-300">✓ {fmtKg(r.kg)} kg × {r.rip}{sec ? ' s' : ''} · RIR {r.rir}</p>
                    <button type="button" className={secondario} onClick={() => annulla(i)} aria-label={`Annulla serie ${i + 1}`}>Annulla</button>
                  </div>
                ) : (
                  <>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center justify-between gap-2"><span className="w-12 text-zinc-300">kg</span><Numero valore={r.kg} onChange={(n) => aggiorna(pr.esercizioId, i, { kg: n })} passoStep={2.5} etichetta={`Chilogrammi serie ${i + 1}`} decimale /></div>
                      <div className="flex items-center justify-between gap-2"><span className="w-12 text-zinc-300">{sec ? 'sec' : 'rip'}</span><Numero valore={r.rip} onChange={(n) => aggiorna(pr.esercizioId, i, { rip: n })} passoStep={1} etichetta={`${sec ? 'Secondi' : 'Ripetizioni'} serie ${i + 1}`} /></div>
                      <div><span className="text-zinc-300">RIR (ripetizioni di riserva)</span>
                        <div role="radiogroup" aria-label={`RIR serie ${i + 1}`} className="mt-1 flex gap-1">
                          {[0, 1, 2, 3, 4, 5].map((v) => (
                            <button key={v} type="button" role="radio" aria-checked={r.rir === v} onClick={() => aggiorna(pr.esercizioId, i, { rir: v })}
                              className={`h-12 min-w-[44px] flex-1 rounded-lg border text-lg font-bold ${r.rir === v ? 'border-orange-400 bg-orange-400 text-zinc-950' : 'border-zinc-600 bg-zinc-800 text-zinc-100'}`}>{v}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => serieFatta(i)} className={`${primario} mt-3 min-h-[56px] w-full text-lg`}>Serie fatta</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {sulCardio && tpl.cardio && (
        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <h2 className="text-xl font-bold text-zinc-100">Cardio</h2>
          <p className="mt-1 text-zinc-300">{tpl.cardio.tipo}, {tpl.cardio.minuti} min, {tpl.cardio.intensita}</p>
          <label className="mt-3 flex min-h-[56px] cursor-pointer items-center gap-3 rounded-lg border border-zinc-700 px-3 text-lg text-zinc-100">
            <input type="checkbox" className="h-7 w-7 accent-orange-400" checked={cardioFatto} onChange={(e) => setCardioFatto(e.target.checked)} />
            Cardio completato
          </label>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button type="button" className={`${secondario} flex-1`} disabled={corrente === 0} onClick={() => setCorrente((c) => c - 1)}>← Precedente</button>
        <button type="button" className={`${secondario} flex-1`} disabled={corrente >= (tpl.cardio ? nEs : nEs - 1)} onClick={() => setCorrente((c) => c + 1)}>Successivo →</button>
      </div>
      <button type="button" className={`${primario} mt-4 w-full`} onClick={() => (fatte < pianificate ? setConferma(true) : void termina())}>{fatte === 0 ? 'Abbandona allenamento' : 'Termina allenamento'}</button>

      {conferma && (
        <div role="alertdialog" aria-modal="true" aria-label="Conferma fine allenamento" className="fixed inset-0 z-30 flex items-end bg-black/70 p-4 sm:items-center">
          <div className="mx-auto w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 p-4">
            <p className="text-lg text-zinc-100">{fatte === 0 ? 'Nessuna serie registrata: l’allenamento non verrà salvato né conteggiato. Abbandonare?' : `Mancano ${pianificate - fatte} serie su ${pianificate}. Terminare comunque?`}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className={`${secondario} flex-1`} onClick={() => setConferma(false)}>Continua</button>
              <button type="button" className={`${primario} flex-1`} onClick={() => void (fatte === 0 ? abbandona() : termina())}>{fatte === 0 ? 'Abbandona' : 'Termina'}</button>
            </div>
          </div>
        </div>
      )}

      {timer && <TimerRecupero key={timer.k} secondi={timer.sec} onChiudi={() => setTimer(null)} />}
    </section>
  )
}

export default function Allenamento() {
  const piano = useLiveQuery(async () => {
    const tutti = await db.piani.toArray()
    return tutti.filter((p) => p.attivo).sort((a, b) => b.creatoIl.localeCompare(a.creatoIl))[0] ?? undefined
  }, [], null)
  const sedute = useLiveQuery(() => db.sedute.toArray(), [], null)

  if (piano === null || sedute === null) return <p className="text-zinc-400">Caricamento…</p>
  if (!piano) {
    return (
      <section>
        <h1 className="text-2xl font-bold text-orange-400">Allenamento</h1>
        <p className="mt-3 text-zinc-300">Non hai una scheda attiva: creane una per iniziare.</p>
        <Link to="/scheda" className={`${primario} mt-4 flex items-center justify-center`}>Vai alla scheda</Link>
      </section>
    )
  }
  return <Avvio key={piano.id} piano={piano} sedute={sedute} />
}

/** Calcola posizione e seduta in corso una sola volta all'apertura (poi lo stato locale prevale). */
function Avvio({ piano, sedute }: { piano: Piano; sedute: SedutaLog[] }) {
  const [iniziale] = useState(() => {
    const inCorso = sedute.filter((s) => s.pianoId === piano.id && !s.completata).sort((a, b) => b.data.localeCompare(a.data))[0]
    const pos = posizione(piano, seduteCompletate(sedute, piano.id))
    return { inCorso, pos, storico: sedute }
  })
  const { inCorso, pos } = iniziale
  const indice = inCorso && inCorso.indiceSeduta < piano.sedute.length ? inCorso.indiceSeduta : pos.indiceSeduta
  const settimana = inCorso?.settimana ?? pos.settimana
  return <Sessione piano={piano} storico={iniziale.storico} inCorso={inCorso} settimana={settimana} indice={indice} deload={settimana === 5} />
}

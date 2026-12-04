import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { ESERCIZI, perId } from '../data/esercizi'
import { alternative, generaPiano, seedRigenera, type Piano } from '../lib/generatore'
import { posizione, prescrizioneSettimana } from '../lib/progressione'
import { seduteCompletate, sostituisciEsercizio } from '../lib/sessione'
import { formatPrescrizione, inSecondi } from '../lib/prescrizione'

const btn = 'min-h-[48px] rounded-lg px-4 text-base font-bold'
const primario = `${btn} bg-orange-400 text-zinc-950`
const secondario = `${btn} border border-zinc-600 bg-zinc-800 text-zinc-100`

export async function attivaNuovoPiano(p: Piano): Promise<void> {
  await db.transaction('rw', db.piani, async () => {
    await db.piani.toCollection().modify({ attivo: false })
    await db.piani.put(p)
  })
}

export default function Scheda() {
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)
  const piano = useLiveQuery(async () => {
    const tutti = await db.piani.toArray()
    return tutti.filter((p) => p.attivo).sort((a, b) => b.creatoIl.localeCompare(a.creatoIl))[0] ?? undefined
  }, [], null)
  const sedute = useLiveQuery(() => db.sedute.toArray(), [], [])
  const [confermaRigenera, setConfermaRigenera] = useState(false)
  const [sostituendo, setSostituendo] = useState<{ seduta: number; id: string } | null>(null)
  const [errore, setErrore] = useState('')

  if (profilo === null || piano === null) return <p className="text-zinc-400">Caricamento…</p>

  if (!profilo) {
    return (
      <section>
        <h1 className="text-2xl font-bold text-orange-400">La tua scheda</h1>
        <p className="mt-3 text-zinc-300">Per creare la scheda serve prima il tuo profilo.</p>
        <Link to="/profilo" className={`${primario} mt-4 flex items-center justify-center`}>Compila il profilo</Link>
      </section>
    )
  }

  async function genera() {
    setErrore('')
    try {
      // prima scheda: derivata dal profilo; "Rigenera": seed mescolato con l'orario, così cambia anche a profilo invariato
      await attivaNuovoPiano(generaPiano(profilo!, ESERCIZI, piano ? seedRigenera(profilo!) : undefined))
      setConfermaRigenera(false)
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Impossibile generare la scheda.')
    }
  }

  if (!piano) {
    return (
      <section>
        <h1 className="text-2xl font-bold text-orange-400">La tua scheda</h1>
        <p className="mt-3 text-zinc-300">Non hai ancora una scheda attiva.</p>
        <button type="button" onClick={genera} className={`${primario} mt-4 w-full`}>Genera la mia scheda</button>
        {errore && <p role="alert" className="mt-3 text-red-300">{errore}</p>}
      </section>
    )
  }

  const pos = posizione(piano, seduteCompletate(sedute, piano.id))
  const modificato = profilo.aggiornatoIl > piano.creatoIl
  // serie già registrate nell'allenamento in corso: quegli esercizi non si sostituiscono finché la seduta è aperta
  const registratiInCorso = new Set(sedute.filter((l) => l.pianoId === piano.id && !l.completata).flatMap((l) => l.serie.map((x) => x.esercizioId)))

  async function sostituisci(indice: number, vecchio: string, nuovo: string) {
    await db.piani.put(sostituisciEsercizio(piano!, indice, vecchio, nuovo))
    setSostituendo(null)
  }

  return (
    <section className="pb-8">
      <h1 className="text-2xl font-bold text-orange-400">La tua scheda</h1>
      <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <p className="text-lg font-semibold text-zinc-100">{piano.split}</p>
        <p className="text-zinc-300">{piano.sedute.length} giorni a settimana · obiettivo: {piano.profilo.obiettivo}</p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-zinc-100">
          Settimana {pos.settimana} di {piano.settimane}
          {pos.deload && <span className="rounded-full bg-sky-300 px-3 py-1 text-sm font-bold text-zinc-950">Settimana di scarico</span>}
        </p>
        <Link to="/allenamento" className={`${primario} mt-3 flex items-center justify-center`}>Vai all’allenamento</Link>
      </div>

      {modificato && <p role="status" className="mt-3 rounded-lg border border-amber-400 bg-amber-950 p-3 text-amber-100">Hai modificato il profilo: nuovi infortuni e attrezzatura valgono per la scheda solo dopo “Rigenera scheda” (le sostituzioni li considerano già).</p>}
      {piano.avvisi.length > 0 && (
        <div className="mt-3 rounded-lg border border-amber-400 bg-amber-950 p-3 text-amber-100">
          <ul className="list-disc space-y-1 pl-5">{piano.avvisi.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      {piano.sedute.map((s, i) => (
        <article key={i} className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <h2 className="text-xl font-bold text-orange-400">Giorno {i + 1} · {s.nome}</h2>
          <ul className="mt-2 divide-y divide-zinc-800">
            {s.esercizi.map((pr) => {
              const e = perId.get(pr.esercizioId)
              const aperto = sostituendo?.seduta === i && sostituendo.id === pr.esercizioId
              const presenti = new Set(s.esercizi.map((x) => x.esercizioId))
              const bloccato = registratiInCorso.has(pr.esercizioId)
              // profilo attuale (non quello salvato alla creazione): rispetta infortuni e attrezzatura aggiornati
              const alt = aperto && e && !bloccato ? alternative(e, profilo, ESERCIZI).filter((a) => !presenti.has(a.id)) : []
              const prSett = prescrizioneSettimana(pr, pos.settimana)
              return (
                <li key={pr.esercizioId} className="py-3">
                  <Link to={`/esercizio/${pr.esercizioId}`} className="text-lg font-semibold text-zinc-100 underline decoration-zinc-600">{e?.nome ?? pr.esercizioId}</Link>
                  <p className="text-zinc-300">{formatPrescrizione(prSett, inSecondi(pr.esercizioId))}</p>
                  {prSett.nota && <p className="text-sm text-zinc-400">{prSett.nota}</p>}
                  <button type="button" onClick={() => setSostituendo(aperto ? null : { seduta: i, id: pr.esercizioId })}
                    aria-expanded={aperto} aria-label={`Sostituisci ${e?.nome ?? pr.esercizioId}`} className={`${secondario} mt-2`}>Sostituisci</button>
                  {aperto && bloccato && (
                    <p role="status" className="mt-2 rounded-lg border border-amber-400 bg-amber-950 p-3 text-amber-100">Hai già registrato serie di questo esercizio nell’allenamento in corso: terminalo o abbandonalo prima di sostituirlo.</p>
                  )}
                  {aperto && e && !bloccato && (
                    <ul className="mt-2 space-y-2" aria-label="Alternative">
                      {alt.map((a) => (
                        <li key={a.id}>
                          <button type="button" onClick={() => sostituisci(i, pr.esercizioId, a.id)}
                            className="min-h-[48px] w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-left text-zinc-100">{a.nome}</button>
                        </li>
                      ))}
                      {alt.length === 0 && <li className="text-zinc-400">Nessuna alternativa disponibile.</li>}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
          {s.cardio && <p className="mt-2 rounded-lg bg-zinc-800 p-3 text-zinc-100">Cardio: {s.cardio.tipo}, {s.cardio.minuti} min, {s.cardio.intensita}</p>}
        </article>
      ))}

      <details className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <summary className="min-h-[48px] cursor-pointer py-3 text-lg font-bold text-orange-400">Perché questa scheda</summary>
        <ul className="space-y-3">
          {piano.spiegazioni.map((x, k) => (
            <li key={k}><p className="text-zinc-100">{x.testo}</p><p className="text-sm text-zinc-400">Fonte: {x.fonte}</p></li>
          ))}
        </ul>
      </details>

      <button type="button" onClick={() => setConfermaRigenera(true)} className={`${secondario} mt-6 w-full`}>Rigenera scheda</button>
      {errore && <p role="alert" className="mt-3 text-red-300">{errore}</p>}
      {confermaRigenera && (
        <div role="alertdialog" aria-modal="true" aria-label="Conferma rigenerazione" className="fixed inset-0 z-30 flex items-end bg-black/70 p-4 sm:items-center">
          <div className="mx-auto w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 p-4">
            <p className="text-lg text-zinc-100">Rigenerare la scheda? La scheda attuale verrà archiviata e ripartirai dalla settimana 1. Lo storico degli allenamenti resta.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setConfermaRigenera(false)} className={`${secondario} flex-1`}>Annulla</button>
              <button type="button" onClick={genera} className={`${primario} flex-1`}>Rigenera</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

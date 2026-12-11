import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { leggiPianoAttivo } from '../lib/piano'
import { db } from '../lib/db'
import { ESERCIZI, perId } from '../data/esercizi'
import { alternative, generaPiano, normalizzaPasso, seedRigenera, type Piano } from '../lib/generatore'
import { posizione, prescrizioneSettimana } from '../lib/progressione'
import { seduteCompletate, sostituisciEsercizio } from '../lib/sessione'
import { etichettaSkill, formatPrescrizione, inSecondi } from '../lib/prescrizione'
import { leggiLivelliSkill, type LivelliSkill } from '../lib/skill'
import { SKILL } from '../data/calisthenics'
import type { SkillId } from '../types'
import { minutiStimati } from '../lib/home'
import { imgUrl } from '../lib/immagini'
import { MiniaturaManichino } from '../components/Manichino'
import { IconaAvanti, IconaCalendario, IconaOrologio } from '../components/Icone'

const primario = 'btn-primario'
const secondario = 'btn-secondario'

export async function attivaNuovoPiano(p: Piano): Promise<void> {
  await db.transaction('rw', db.piani, async () => {
    await db.piani.toCollection().modify({ attivo: false })
    await db.piani.put(p)
  })
}

/** Skill il cui livello salvato non corrisponde più al piano (es. test rifatto nel profilo): serve rigenerare. */
function skillDaAggiornare(piano: Piano, livelli: LivelliSkill): SkillId[] {
  const prs = piano.sedute.flatMap((s) => s.esercizi)
  const ids = [...new Set(prs.map((pr) => pr.skill).filter((id): id is SkillId => !!id && !!SKILL[id]))]
  return ids.filter((id) => {
    const passo = prs.find((pr) => pr.skill === id && pr.ruolo === 'skill')
    const nelPiano = passo ? SKILL[id].passi.findIndex((x) => x.esercizioId === passo.esercizioId) : -1
    return livelli[id] !== undefined && normalizzaPasso(SKILL[id], livelli[id]) !== nelPiano
  })
}

export default function Scheda() {
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)
  const piano = useLiveQuery(leggiPianoAttivo, [], null)
  const sedute = useLiveQuery(() => db.sedute.toArray(), [], [])
  const livelli = useLiveQuery(leggiLivelliSkill, [], {} as LivelliSkill)
  const [confermaRigenera, setConfermaRigenera] = useState(false)
  const [sostituendo, setSostituendo] = useState<{ seduta: number; id: string } | null>(null)
  const [errore, setErrore] = useState('')

  if (profilo === null || piano === null) return <p className="text-slate-600">Caricamento…</p>

  if (!profilo) {
    return (
      <section>
        <h1 className="titolo-pagina">La tua <b>scheda</b></h1>
        <p className="mt-3 testo-2">Per creare la scheda serve prima il tuo profilo.</p>
        <Link to="/profilo" className={`${primario} mt-5 w-full`}>Compila il profilo</Link>
      </section>
    )
  }

  async function genera() {
    setErrore('')
    try {
      // prima scheda: derivata dal profilo; "Rigenera": seed mescolato con l'orario, così cambia anche a profilo invariato
      await attivaNuovoPiano(generaPiano(profilo!, ESERCIZI, piano ? seedRigenera(profilo!) : undefined, await leggiLivelliSkill()))
      setConfermaRigenera(false)
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Impossibile generare la scheda.')
    }
  }

  if (!piano) {
    return (
      <section>
        <h1 className="titolo-pagina">La tua <b>scheda</b></h1>
        <p className="mt-3 testo-2">Non hai ancora una scheda attiva. La generiamo dal tuo profilo: giorni, attrezzatura, obiettivo e zone da proteggere.</p>
        <button type="button" onClick={genera} className={`${primario} mt-5 h-[56px] w-full`}>Genera la mia scheda</button>
        {errore && <p role="alert" className="errore mt-3">{errore}</p>}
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
      <h1 className="titolo-pagina">La tua <b>scheda</b></h1>
      <div className="card-scura su-scuro isolate mt-5 p-5">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_95%_10%,#8ea3b8_0%,transparent_70%)]" />
        <p className="text-[15px] text-white/80">Piano attivo</p>
        <p className="mt-1 text-[26px] font-light leading-tight tracking-tight">{piano.split}</p>
        <p className="mt-1 text-sm text-white/80">{piano.sedute.length} giorni a settimana · obiettivo: {piano.profilo.obiettivo}</p>
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <span className="vetro-scuro inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[13px] font-medium"><IconaCalendario size={16} />Settimana {pos.settimana} di {piano.settimane}</span>
          {pos.deload && <span className="inline-flex min-h-[34px] items-center rounded-full bg-white/90 px-3 text-[13px] font-medium text-notte-800">Settimana di scarico</span>}
        </p>
        <Link to="/allenamento" className="mt-5 flex h-[56px] w-full items-center justify-center gap-2 rounded-full bg-white/95 text-base font-medium text-slate-900 shadow-galleggia transition-colors hover:bg-white lg:inline-flex lg:w-auto lg:px-8">Vai all’allenamento <IconaAvanti size={18} /></Link>
      </div>

      {modificato && <p role="status" className="avviso mt-3">Hai modificato il profilo: nuovi infortuni e attrezzatura valgono per la scheda solo dopo “Rigenera scheda” (le sostituzioni li considerano già).</p>}
      {skillDaAggiornare(piano, livelli).map((id) => (
        <p key={id} role="status" className="avviso mt-3">Il livello di {SKILL[id].nome} è cambiato: rigenera la scheda per applicarlo.</p>
      ))}
      {piano.avvisi.length > 0 && (
        <div className="avviso mt-3">
          <ul className="list-disc space-y-1 pl-5">{piano.avvisi.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      {/* ≥1024px: una colonna per seduta */}
      <div className="lg:mt-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 xl:grid-cols-3">
      {piano.sedute.map((s, i) => (
        <article key={i} className={`card mt-4 lg:mt-0 ${i === pos.indiceSeduta ? 'ring-2 ring-acciaio-400/70' : ''}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-slate-600">Giorno {i + 1}{i === pos.indiceSeduta ? ' · il prossimo' : ''}</p>
              <h2 className="titolo-sezione mt-0.5">{s.nome}</h2>
            </div>
            <span className="etichetta shrink-0"><IconaOrologio size={15} />≈ {minutiStimati(s)} min</span>
          </div>
          <ul className="elenco mt-3">
            {s.esercizi.map((pr) => {
              const e = perId.get(pr.esercizioId)
              const aperto = sostituendo?.seduta === i && sostituendo.id === pr.esercizioId
              const presenti = new Set(s.esercizi.map((x) => x.esercizioId))
              const bloccato = registratiInCorso.has(pr.esercizioId)
              // profilo attuale (non quello salvato alla creazione): rispetta infortuni e attrezzatura aggiornati
              const alt = aperto && e && !bloccato ? alternative(e, profilo, ESERCIZI).filter((a) => !presenti.has(a.id)) : []
              const prSett = prescrizioneSettimana(pr, pos.settimana)
              return (
                <li key={pr.esercizioId} className="py-3.5">
                  <div className="flex gap-3">
                    {e?.immagini[0]
                      ? <span aria-hidden="true" className="relative isolate h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-acciaio-500"><img crossOrigin="anonymous" src={imgUrl(e.immagini[0])} alt="" loading="lazy" className="foto-tonata h-full w-full object-cover" /><span className="velo-acciaio" /></span>
                      : e?.posa ? <MiniaturaManichino posa={e.posa} primari={e.primari} className="h-14 w-14" />
                      : <span aria-hidden="true" className="h-14 w-14 shrink-0 rounded-2xl bg-acciaio-300" />}
                    <div className="min-w-0">
                      {etichettaSkill(pr) && <p className="mb-1 inline-flex min-h-[28px] items-center rounded-full bg-acciaio-600 px-3 text-[13px] font-medium text-white">{etichettaSkill(pr)}</p>}
                      <Link to={`/esercizio/${pr.esercizioId}`} className="block text-[17px] font-medium leading-snug text-slate-900 underline decoration-slate-400 underline-offset-4">{e?.nome ?? pr.esercizioId}</Link>
                      <p className="mt-0.5 text-slate-700">{formatPrescrizione(prSett, inSecondi(pr.esercizioId))}</p>
                      {prSett.nota && <p className="text-sm text-slate-600">{prSett.nota}</p>}
                      {/* il passo della skill cambia solo con l'avanzamento o il test, non con un esercizio generico */}
                      {pr.ruolo !== 'skill' && <button type="button" onClick={() => setSostituendo(aperto ? null : { seduta: i, id: pr.esercizioId })}
                        aria-expanded={aperto} aria-label={`Sostituisci ${e?.nome ?? pr.esercizioId}`} className={`${secondario} mt-2.5 min-h-[44px] text-sm`}>Sostituisci</button>}
                    </div>
                  </div>
                  {aperto && bloccato && (
                    <p role="status" className="avviso mt-2">Hai già registrato serie di questo esercizio nell’allenamento in corso: terminalo o abbandonalo prima di sostituirlo.</p>
                  )}
                  {aperto && e && !bloccato && (
                    <ul className="mt-2 space-y-2" aria-label="Alternative">
                      {alt.map((a) => (
                        <li key={a.id}>
                          <button type="button" onClick={() => sostituisci(i, pr.esercizioId, a.id)}
                            className="vetro-forte min-h-[48px] w-full rounded-2xl px-4 text-left text-slate-900 hover:bg-white active:bg-white">{a.nome}</button>
                        </li>
                      ))}
                      {alt.length === 0 && <li className="text-slate-600">Nessuna alternativa disponibile.</li>}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
          {s.cardio && <p className="mt-2 rounded-2xl bg-acciaio-100/80 p-3 text-slate-800">Cardio: {s.cardio.tipo}, {s.cardio.minuti} min, {s.cardio.intensita}</p>}
        </article>
      ))}
      </div>

      <details className="card mt-4 py-2">
        <summary className="min-h-[48px] cursor-pointer py-3 text-lg font-medium text-slate-900">Perché questa scheda</summary>
        <ul className="space-y-3">
          {piano.spiegazioni.map((x, k) => (
            <li key={k}><p className="text-slate-800">{x.testo}</p><p className="text-sm text-slate-600">Fonte: {x.fonte}</p></li>
          ))}
        </ul>
      </details>

      <button type="button" onClick={() => setConfermaRigenera(true)} className={`${secondario} mt-6 w-full lg:w-auto lg:px-8`}>Rigenera scheda</button>
      {errore && <p role="alert" className="errore mt-3">{errore}</p>}
      {confermaRigenera && (
        <div role="alertdialog" aria-modal="true" aria-label="Conferma rigenerazione" className="dialogo-sfondo">
          <div className="dialogo">
            <p className="text-lg text-slate-900">Rigenerare la scheda? La scheda attuale verrà archiviata e ripartirai dalla settimana 1. Lo storico degli allenamenti resta.</p>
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

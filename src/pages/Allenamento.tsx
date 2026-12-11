import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import ImportaWatch from '../components/ImportaWatch'
import { leggiPianoAttivo } from '../lib/piano'
import { db, type SedutaLog, type SerieLog } from '../lib/db'
import { avanzaSkillNelPiano, normalizzaPasso, storicoPasso, valutaAvanzamento, type Piano, type Prescrizione } from '../lib/generatore'
import { perId } from '../data/esercizi'
import { SKILL } from '../data/calisthenics'
import { leggiLivelliSkill, salvaLivelloSkill } from '../lib/skill'
import type { SkillId } from '../types'
import { posizione, prescrizioneSettimana, prossimoCarico } from '../lib/progressione'
import { riconciliaRighe, riscaldamento, seduteCompletate, ultimoStorico } from '../lib/sessione'
import AnimazioneEsercizio from '../components/AnimazioneEsercizio'
import TimerRecupero, { preparaAudio } from '../components/TimerRecupero'
import { etichettaSkill, formatPrescrizione, inSecondi } from '../lib/prescrizione'
import { parseDecimale } from '../lib/numeri'
import { IconaAvanti, IconaIndietro, IconaSpunta } from '../components/Icone'

interface Riga { kg: number; rip: number; rir: number; fatta: boolean }
type Righe = Record<string, Riga[]>

const primario = 'btn-primario'
const secondario = 'btn-secondario'
const passo = 'vetro-forte flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[28px] font-light text-slate-900 hover:bg-white active:bg-white'

const fmtKg = (n: number) => String(n).replace('.', ',')
const nomeIt = (id: string) => perId.get(id)?.nome ?? id
/** "ad" davanti a vocale ("Passare ad Advanced…"), altrimenti "a". */
const a_ad = (t: string) => (/^[aeiouAEIOU]/.test(t) ? 'ad' : 'a')

/** Proposta di fine seduta: passo successivo ('avanza') o precedente ('regredisci'); `verso` è il passo proposto. */
interface Proposta { skill: SkillId; passo: number; tipo: 'avanza' | 'regredisci'; verso: number; esito?: 'si' | 'no' | 'errore' }

/**
 * Proposte di fine seduta: per ogni passo di skill della seduta, `valutaAvanzamento` sulle serie registrate
 * (mai in settimana di scarico). Le skill ancora alle propedeutiche ricevono l'invito a rifare il test.
 */
function proposteSkill(prs: Prescrizione[], storico: SedutaLog[], piani: Piano[], serie: SerieLog[], settimana: number): Proposta[] {
  const out: Proposta[] = []
  for (const pr of prs) {
    if (pr.ruolo !== 'skill' || !pr.skill || !SKILL[pr.skill]) continue
    const skill = SKILL[pr.skill]
    const passo = skill.passi.findIndex((x) => x.esercizioId === pr.esercizioId)
    if (passo < 0) continue
    // sedute precedenti in cui questo esercizio era il passo della skill, poi quella appena finita
    const sedute = [...storicoPasso(storico, piani, skill.id, pr.esercizioId), serie]
    const esito = valutaAvanzamento(skill, passo, sedute, prescrizioneSettimana(pr, settimana).serie, settimana)
    if (esito !== 'resta') out.push({ skill: skill.id, passo, tipo: esito, verso: esito === 'avanza' ? passo + 1 : passo - 1 })
  }
  return out
}

function PropostaSkill({ p, onRisposta }: { p: Proposta; onRisposta: (si: boolean) => void }) {
  const skill = SKILL[p.skill]
  const ps = skill.passi[p.passo]
  const attuale = nomeIt(ps.esercizioId)
  const verso = nomeIt(skill.passi[p.verso].esercizioId)
  const avanza = p.tipo === 'avanza'
  if (p.esito === 'si') return <p role="status" className="card mt-4 p-4 text-slate-800">Fatto: dalla prossima seduta lavori su {verso}.</p>
  if (p.esito === 'no') return null
  const u = ps.obiettivo.tipo === 'secondi' ? ' s' : ' ripetizioni'
  return (
    <div className="card mt-4 p-4" role="group" aria-label={`${avanza ? 'Avanzamento' : 'Passo indietro'} ${skill.nome}`}>
      <p className="text-sm text-slate-600">Skill · {skill.nome}</p>
      {avanza
        ? <p className="mt-1 text-lg text-slate-900">Hai superato {attuale}! Passare {a_ad(verso)} {verso}?</p>
        : <p className="mt-1 text-lg text-slate-900">Per due sedute di fila sei rimasto sotto {ps.obiettivo.min}{u} in {attuale}. Vuoi tornare per un po’ {a_ad(verso)} {verso}?</p>}
      {avanza && <p className="mt-1 text-sm text-slate-600">Hai raggiunto {ps.obiettivo.max}{u} in ogni serie per due sedute di fila.</p>}
      {p.esito === 'errore' && <p role="alert" className="errore mt-2">Non sono riuscito a salvare il nuovo passo, riprova.</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" className={`${secondario} min-h-[48px] flex-1`} onClick={() => onRisposta(false)}>{avanza ? 'Non ancora' : 'No, resto qui'}</button>
        <button type="button" className={`${primario} min-h-[48px] flex-1`} onClick={() => onRisposta(true)}>{avanza ? 'Sì' : 'Sì, torno indietro'}</button>
      </div>
    </div>
  )
}

function Numero({ valore, onChange, passoStep, etichetta, decimale, min = 0 }: { valore: number; onChange: (n: number) => void; passoStep: number; etichetta: string; decimale?: boolean; min?: number }) {
  const [txt, setTxt] = useState(fmtKg(valore))
  const ultimo = useRef(valore)
  useEffect(() => { if (valore !== ultimo.current) { ultimo.current = valore; setTxt(fmtKg(valore)) } }, [valore])
  const imposta = (n: number) => { const v = Math.max(min, Math.round(n * 100) / 100); ultimo.current = v; setTxt(fmtKg(v)); onChange(v) }
  return (
    <div className="flex items-center gap-2" role="group" aria-label={etichetta}>
      <button type="button" className={passo} aria-label={`${etichetta} meno`} onClick={() => imposta(valore - passoStep)}>−</button>
      <input type="text" inputMode={decimale ? 'decimal' : 'numeric'} aria-label={etichetta} value={txt}
        onChange={(e) => {
          setTxt(e.target.value)
          const n = parseDecimale(e.target.value)
          if (n !== null && n >= min) { ultimo.current = n; onChange(n) }
        }}
        onBlur={() => setTxt(fmtKg(valore))}
        className="h-14 w-[84px] min-w-0 rounded-full border border-white/80 bg-white/80 text-center text-[26px] font-light tabular-nums text-slate-900 focus:border-acciaio-500 focus:outline-none focus:ring-2 focus:ring-acciaio-400/60" />
      <button type="button" className={passo} aria-label={`${etichetta} più`} onClick={() => imposta(valore + passoStep)}>+</button>
    </div>
  )
}

function righePrescrizione(pr: Prescrizione, settimana: number, storico: SedutaLog[], salvate: SerieLog[]): Riga[] {
  const p = prescrizioneSettimana(pr, settimana)
  const e = perId.get(pr.esercizioId)
  const sug = prossimoCarico(ultimoStorico(storico, pr.esercizioId), p, e).kg
  const fatte = salvate.filter((s) => s.esercizioId === pr.esercizioId)
  // passo di skill: si parte dal minimo (o dall'ultimo valore, se più basso); il massimo va scritto, non basta confermare
  const ultimo = pr.ruolo === 'skill' ? ultimoStorico(storico, pr.esercizioId).map((x) => x.rip).filter(Number.isFinite) : []
  const rip = pr.ruolo === 'skill' ? Math.min(p.ripMin, ...(ultimo.length ? [Math.max(...ultimo)] : [])) : p.ripMax
  return Array.from({ length: Math.max(p.serie, fatte.length) }, (_, i) =>
    fatte[i] ? { kg: fatte[i].kg, rip: fatte[i].rip, rir: fatte[i].rir, fatta: true } : { kg: sug, rip, rir: p.rir, fatta: false })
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
  const [proposte, setProposte] = useState<Proposta[]>([])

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
  const sug = useMemo(() => {
    if (!pr || !prSett) return undefined
    // passo della skill: niente carico da suggerire, conta l'obiettivo per l'avanzamento
    if (pr.ruolo === 'skill') {
      return { kg: 0, motivo: deload
        ? 'Settimana di scarico: tenute pulite e lontane dal limite, niente test del passo successivo.'
        : `Obiettivo del passo: ${pr.ripMax}${sec ? ' s' : ' ripetizioni'} pulite in ogni serie, per due sedute di fila; scrivi il valore che fai davvero.` }
    }
    return prossimoCarico(ultimoStorico(storico, pr.esercizioId), prSett, esercizio)
  }, [pr, prSett, esercizio, storico, deload, sec])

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
    // lo storico esclude la seduta appena salvata (la si aggiunge in fondo)
    const piani = await db.piani.toArray().catch(() => [piano])
    setProposte(proposteSkill(prs, storico.filter((l) => l.id !== idSeduta), piani, appiattisci(righe), settimana))
    setErroreSalva(false); setTimer(null); setConferma(false); setFinito(true)
  }

  /** "Sì": salva il nuovo livello e aggiorna in place le voci 'skill' del piano attivo (stesso piano, storico e mesociclo invariati). */
  async function rispondi(skill: SkillId, si: boolean) {
    const p = proposte.find((x) => x.skill === skill)
    if (!p) return
    let esito: Proposta['esito'] = 'no'
    if (si) {
      try {
        // avanzando non si scende mai sotto il livello salvato (es. test rifatto più in alto nel frattempo);
        // il passo indietro è una scelta esplicita
        const salvato = normalizzaPasso(SKILL[skill], (await leggiLivelliSkill())[skill])
        const nuovo = p.tipo === 'avanza' ? Math.max(salvato, p.verso) : p.verso
        await salvaLivelloSkill(skill, nuovo)
        const attuale = (await db.piani.get(piano.id)) ?? piano
        await db.piani.put(avanzaSkillNelPiano(attuale, skill, nuovo, new Date().toISOString()))
        setProposte((l) => l.map((x) => (x.skill === skill ? { ...x, verso: nuovo } : x)))
        esito = 'si'
      } catch { esito = 'errore' }
    }
    setProposte((l) => l.map((x) => (x.skill === skill ? { ...x, esito } : x)))
  }

  async function abbandona() {
    try {
      await db.sedute.where('pianoId').equals(piano.id).filter((l) => !l.completata).delete()
    } catch { setErroreSalva(true); setConferma(false); return }
    setTimer(null); setConferma(false); setAbbandonato(true)
  }

  if (abbandonato) {
    return (
      <section className="mx-auto max-w-[680px]">
        <h1 className="titolo-pagina">Allenamento <b>abbandonato</b></h1>
        <p className="mt-3 testo-2">Nessuna serie salvata: la scheda resta alla stessa seduta.</p>
        <Link to="/scheda" className={`${primario} mt-5 w-full`}>Torna alla scheda</Link>
      </section>
    )
  }

  // skill ancora alle propedeutiche (livello -1) in questa seduta: invito a rifare il test
  const primiPassi = [...new Set(prs.filter((x) => x.ruolo === 'propedeutica' && x.skill && SKILL[x.skill]).map((x) => x.skill!))]
    .filter((id) => !prs.some((x) => x.skill === id && x.ruolo === 'skill'))

  if (finito) {
    return (
      <section className="mx-auto max-w-[680px]">
        <h1 className="titolo-pagina">Allenamento <b>completato</b></h1>
        <p className="mt-3 text-lg text-slate-700">Ottimo lavoro! Hai registrato {fatte} serie.</p>
        {proposte.map((p) => <PropostaSkill key={p.skill} p={p} onRisposta={(si) => void rispondi(p.skill, si)} />)}
        {!deload && primiPassi.map((id) => {
          const primo = SKILL[id].passi[0]
          return (
            <div key={id} className="card mt-4 p-4">
              <p className="text-sm text-slate-600">Skill · {SKILL[id].nome}</p>
              <p className="mt-1 text-slate-800">Quando riesci a {primo.obiettivo.tipo === 'secondi' ? 'tenere' : 'fare una ripetizione pulita di'} {nomeIt(primo.esercizioId)}{primo.obiettivo.tipo === 'secondi' ? ' per 5 secondi' : ''}, rifai il test nel profilo e rigenera la scheda.</p>
              <Link to="/profilo" className={`${secondario} mt-3 min-h-[48px] w-full`}>Prova il primo passo</Link>
            </div>
          )
        })}
        <ImportaWatch variante="compatto" />
        <Link to="/scheda" className={`${primario} mt-5 w-full`}>Torna alla scheda</Link>
      </section>
    )
  }

  const righeCorr = pr ? (righe[pr.esercizioId] ?? []) : []
  const prossimaDaFare = righeCorr.findIndex((x) => !x.fatta)
  const warm = corrente === 0 && pr && righeCorr.length > 0 && !sec ? riscaldamento(righeCorr[0].kg || sug?.kg || 0) : []

  return (
    <section className="mx-auto max-w-[680px] pb-40 lg:pb-16">
      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        Settimana {settimana} · Giorno {indice + 1}
        {deload && <span className="rounded-full bg-acciaio-600 px-3 py-1 text-xs font-medium text-white">Settimana di scarico</span>}
      </p>
      <h1 className="titolo-pagina mt-1">{tpl.nome}</h1>
      {erroreSalva && <p role="alert" className="errore mt-3 font-medium">Salvataggio non riuscito: riprova</p>}

      <ol className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]" aria-label="Esercizi della seduta">
        {prs.map((p, i) => {
          const tutte = (righe[p.esercizioId] ?? []).every((x) => x.fatta)
          return (
            <li key={p.esercizioId} className="shrink-0">
              <button type="button" onClick={() => setCorrente(i)} aria-current={i === corrente ? 'step' : undefined} aria-label={`Esercizio ${i + 1}: ${perId.get(p.esercizioId)?.nome ?? p.esercizioId}${tutte ? ' (completato)' : ''}`}
                className={`flex h-12 w-12 items-center justify-center rounded-full text-lg ${i === corrente ? 'bg-notte-800 font-medium text-white shadow-[0_0_0_3px_rgba(169,188,207,0.8)]' : tutte ? 'bg-acciaio-500 text-white' : 'vetro text-slate-800'}`}>{tutte ? <IconaSpunta size={20} /> : i + 1}</button>
            </li>
          )
        })}
        {tpl.cardio && (
          <li className="shrink-0"><button type="button" onClick={() => setCorrente(nEs)} aria-label="Cardio" aria-current={sulCardio ? 'step' : undefined}
            className={`h-12 rounded-full px-4 text-base ${sulCardio ? 'bg-notte-800 font-medium text-white shadow-[0_0_0_3px_rgba(169,188,207,0.8)]' : cardioFatto ? 'bg-acciaio-500 text-white' : 'vetro text-slate-800'}`}>Cardio</button></li>
        )}
      </ol>

      {!sulCardio && pr && prSett && (
        <div className="mt-4">
          <div className="mt-1"><AnimazioneEsercizio immagini={esercizio?.immagini ?? []} nome={esercizio?.nome} posa={esercizio?.posa} muscoli={esercizio ? { primari: esercizio.primari, secondari: esercizio.secondari } : undefined} /></div>
          {etichettaSkill(pr) && <p className="mt-4 inline-flex min-h-[30px] items-center rounded-full bg-acciaio-600 px-3 text-sm font-medium text-white">{etichettaSkill(pr)}</p>}
          <h2 className="mt-4 text-[22px] font-normal leading-tight tracking-tight text-slate-900"><Link to={`/esercizio/${pr.esercizioId}`} className="underline decoration-slate-400 underline-offset-4">{esercizio?.nome ?? pr.esercizioId}</Link></h2>
          <p className="mt-1 text-lg text-slate-700">{formatPrescrizione(prSett, sec)}</p>
          {prSett.nota && <p className="text-sm text-slate-600">{prSett.nota}</p>}
          {sug && <p className="card mt-3 p-4 text-slate-700">{sug.kg > 0 ? <strong className="font-semibold text-slate-900">Carico suggerito: {fmtKg(sug.kg)} kg. </strong> : null}{sug.motivo}</p>}

          {warm.length > 0 && (
            <div className="mt-3 rounded-[24px] border border-white/70 bg-acciaio-100/60 p-4">
              <p className="font-medium text-slate-900">Riscaldamento</p>
              <ul className="mt-1 text-slate-700">
                {warm.map((w, k) => <li key={k}>{w.kg === 0 ? `${w.rip} ripetizioni a vuoto / a corpo libero` : `${fmtKg(w.kg)} kg × ${w.rip}`}</li>)}
              </ul>
            </div>
          )}

          <ul className="mt-4 space-y-3">
            {righeCorr.map((r, i) => (
              <li key={i} className={`rounded-[28px] p-4 ${r.fatta ? 'border border-acciaio-300 bg-acciaio-100/70' : i === prossimaDaFare ? 'vetro-forte ring-2 ring-acciaio-500/70' : 'vetro'}`}>
                <p className="font-medium text-slate-900">Serie {i + 1}</p>
                {r.fatta ? (
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-lg text-slate-800"><span className="text-acciaio-700"><IconaSpunta size={20} /></span>{fmtKg(r.kg)} kg × {r.rip}{sec ? ' s' : ''} · RIR {r.rir}</p>
                    <button type="button" className={`${secondario} min-h-[44px] text-sm`} onClick={() => annulla(i)} aria-label={`Annulla serie ${i + 1}`}>Annulla</button>
                  </div>
                ) : (
                  <>
                    <div className="mt-3 space-y-3">
                      <div className="flex items-center justify-between gap-2"><span className="w-12 text-slate-600">kg</span><Numero valore={r.kg} onChange={(n) => aggiorna(pr.esercizioId, i, { kg: n })} passoStep={2.5} etichetta={`Chilogrammi serie ${i + 1}`} decimale /></div>
                      <div className="flex items-center justify-between gap-2"><span className="w-12 text-slate-600">{sec ? 'sec' : 'rip'}</span><Numero valore={r.rip} onChange={(n) => aggiorna(pr.esercizioId, i, { rip: n })} passoStep={1} etichetta={`${sec ? 'Secondi' : 'Ripetizioni'} serie ${i + 1}`} /></div>
                      <div><span className="text-sm text-slate-600">RIR (ripetizioni di riserva)</span>
                        <div role="radiogroup" aria-label={`RIR serie ${i + 1}`} className="mt-1.5 flex gap-1.5">
                          {[0, 1, 2, 3, 4, 5].map((v) => (
                            <button key={v} type="button" role="radio" aria-checked={r.rir === v} onClick={() => aggiorna(pr.esercizioId, i, { rir: v })}
                              className={`h-12 min-w-[44px] flex-1 rounded-full text-lg ${r.rir === v ? 'bg-acciaio-600 font-medium text-white shadow-[0_0_0_3px_rgba(169,188,207,0.7)]' : 'border border-white/80 bg-white/70 text-slate-800'}`}>{v}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => serieFatta(i)} className={`${primario} mt-4 min-h-[56px] w-full text-lg`}>Serie fatta</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {sulCardio && tpl.cardio && (
        <div className="card mt-4">
          <h2 className="titolo-sezione">Cardio</h2>
          <p className="mt-1 text-slate-700">{tpl.cardio.tipo}, {tpl.cardio.minuti} min, {tpl.cardio.intensita}</p>
          <label className="vetro-forte mt-3 flex min-h-[56px] cursor-pointer items-center gap-3 rounded-full px-5 text-lg text-slate-900">
            <input type="checkbox" className="h-6 w-6 accent-acciaio-600" checked={cardioFatto} onChange={(e) => setCardioFatto(e.target.checked)} />
            Cardio completato
          </label>
        </div>
      )}

      <div className="mt-5 flex gap-2">
        <button type="button" className={`${secondario} flex-1`} disabled={corrente === 0} onClick={() => setCorrente((c) => c - 1)}><IconaIndietro size={18} />Precedente</button>
        <button type="button" className={`${secondario} flex-1`} disabled={corrente >= (tpl.cardio ? nEs : nEs - 1)} onClick={() => setCorrente((c) => c + 1)}>Successivo<IconaAvanti size={18} /></button>
      </div>
      <button type="button" className={`${primario} mt-4 w-full`} onClick={() => (fatte < pianificate ? setConferma(true) : void termina())}>{fatte === 0 ? 'Abbandona allenamento' : 'Termina allenamento'}</button>

      {conferma && (
        <div role="alertdialog" aria-modal="true" aria-label="Conferma fine allenamento" className="dialogo-sfondo">
          <div className="dialogo">
            <p className="text-lg text-slate-900">{fatte === 0 ? 'Nessuna serie registrata: l’allenamento non verrà salvato né conteggiato. Abbandonare?' : `Mancano ${pianificate - fatte} serie su ${pianificate}. Terminare comunque?`}</p>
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
  const piano = useLiveQuery(leggiPianoAttivo, [], null)
  const sedute = useLiveQuery(() => db.sedute.toArray(), [], null)

  if (piano === null || sedute === null) return <p className="text-slate-600">Caricamento…</p>
  if (!piano) {
    return (
      <section className="mx-auto max-w-[680px]">
        <h1 className="titolo-pagina">Pronto ad <b>allenarti</b>?</h1>
        <p className="mt-3 testo-2">Non hai una scheda attiva: creane una per iniziare.</p>
        <Link to="/scheda" className={`${primario} mt-5 w-full`}>Vai alla scheda</Link>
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

import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { SKILL, type PassoSkill, type Skill as SkillT } from '../data/calisthenics'
import { perId } from '../data/esercizi'
import { NOME_ATTREZZO, NOME_LIVELLO } from '../data/etichette'
import { BRACCIA_TESE, motivoPassoDettaglio, motivoSkillEsclusa, normalizzaPasso, type MotivoPasso, type Piano } from '../lib/generatore'
import { leggiLivelliSkill, salvaLivelloSkill, skillDaAggiornare } from '../lib/skill'
import { leggiPianoAttivo } from '../lib/piano'
import { db } from '../lib/db'
import { imgUrl } from '../lib/immagini'
import { MiniaturaManichino } from '../components/Manichino'
import TestSkill from '../components/TestSkill'
import { IconaAvanti, IconaIndietro } from '../components/Icone'
import type { Esercizio, SkillId } from '../types'

/**
 * Serie del passo senza una scheda: il generatore ne prescrive 4, oppure 3 quando due skill sono nella stessa seduta
 * (prescrizionePasso). Per avanzare, ogni serie prescritta deve arrivare al massimo per 2 sedute di fila.
 */
const SERIE_PASSO = '3–4'
/** Skill a una gamba: obiettivi per gamba (stessa regola del generatore). */
const PER_GAMBA = new Set<SkillId>(['pistol_squat'])

const intervallo = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`)

/** "3–4 × 10–15 s", "4 × 5–8", "3–4 × 5–8 per gamba". `serie` = valore della scheda, se c'è. */
export function obiettivoPasso(skill: SkillT, p: PassoSkill, serie = SERIE_PASSO): string {
  const { tipo, min, max } = p.obiettivo
  return `${serie} × ${intervallo(min, max)}${tipo === 'secondi' ? ' s' : ''}${PER_GAMBA.has(skill.id) ? ' per gamba' : ''}`
}

/** Serie del passo nella scheda attiva (sedute piene; la pratica breve della verticale è a parte), es. "4" o "3–4". */
function serieNelPiano(piano: Piano | undefined | null, skill: SkillT, esercizioId: string): string | undefined {
  const serie = (piano?.sedute ?? []).flatMap((s) => s.esercizi)
    .filter((pr) => pr.skill === skill.id && pr.ruolo === 'skill' && pr.esercizioId === esercizioId && !pr.nota?.startsWith('Pratica breve'))
    .map((pr) => pr.serie)
  return serie.length ? intervallo(Math.min(...serie), Math.max(...serie)) : undefined
}

/** "Basta il pavimento" oppure i gruppi di attrezzi alternativi: "Sbarra o anelli". */
function testoAttrezzi(s: SkillT): string {
  if (s.attrezzi.length === 0) return 'Nessun attrezzo: basta il pavimento'
  const t = s.attrezzi.map((g) => g.map((a) => NOME_ATTREZZO[a].toLowerCase()).join(' e ')).join(' o ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const nomeEsercizio = (id: string) => perId.get(id)?.nome ?? id

/** Figura dell'esercizio (manichino disegnato o foto), con etichetta per i lettori di schermo. */
function Figura({ e }: { e?: Esercizio }) {
  const [ko, setKo] = useState(false)
  const cls = 'h-[60px] w-[76px] shrink-0'
  if (!e) return <span aria-hidden="true" className={`${cls} rounded-2xl bg-acciaio-200`} />
  const etichetta = `Figura: ${e.nome}`
  if (e.posa) return <span role="img" aria-label={etichetta} className={cls}><MiniaturaManichino posa={e.posa} primari={e.primari} className="h-full w-full" /></span>
  if (e.immagini[0] && !ko) {
    return (
      <span className={`relative isolate ${cls} overflow-hidden rounded-2xl bg-acciaio-500`}>
        <img crossOrigin="anonymous" src={imgUrl(e.immagini[0])} alt={etichetta} loading="lazy" onError={() => setKo(true)} className="foto-tonata h-full w-full object-cover" /><span className="velo-acciaio" />
      </span>
    )
  }
  return <span aria-hidden="true" className={`${cls} rounded-2xl bg-acciaio-200`} />
}

/** Riga con figura e link all'esercizio: tutta la riga è cliccabile (link "allargato"), il nome resta il testo del link. */
function RigaEsercizio({ id, titolo, dettaglio, attuale = false }: { id: string; titolo: ReactNode; dettaglio?: ReactNode; attuale?: boolean }) {
  const e = perId.get(id)
  return (
    <li aria-current={attuale ? 'step' : undefined}
      className={`relative flex min-h-[76px] items-center gap-3 rounded-[24px] p-2 pr-4 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-notte-700 ${attuale ? 'border border-acciaio-400 bg-acciaio-100/90' : 'vetro hover:bg-white/80'}`}>
      <Figura e={e} />
      <span className="min-w-0 flex-1">
        {attuale && <span className="mb-1 inline-block rounded-full bg-notte-800 px-2.5 py-0.5 text-xs font-medium text-white">Sei qui</span>}
        <Link to={`/esercizio/${encodeURIComponent(id)}`}
          className="block font-medium leading-snug text-slate-900 outline-none after:absolute after:inset-0 after:rounded-[24px] after:content-['']">
          {titolo}
        </Link>
        {dettaglio && <span className="mt-0.5 block text-sm text-slate-600">{dettaglio}</span>}
      </span>
      <span aria-hidden="true" className="text-slate-500"><IconaAvanti size={18} /></span>
    </li>
  )
}

function Card({ id, titolo, children, className = '' }: { id: string; titolo: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`card mt-4 ${className}`}>
      <h2 id={id} className="titolo-sezione">{titolo}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

/** Skill saltata per il passo attuale: la riga sanitaria solo se il motivo è una zona d'infortunio. */
export function AvvisoPassoEscluso({ nome, motivo }: { nome: string; motivo: MotivoPasso }) {
  return (
    <p className="avviso mt-4 text-sm">
      La scheda per ora salta {nome}: {motivo.testo}.{' '}
      {motivo.zona
        ? <>Riprendila solo con il via libera del medico o del fisioterapista, oppure scegli un’altra skill nel <Link to="/profilo" className="font-medium underline">profilo</Link>.</>
        : <>Controlla l’attrezzatura nel <Link to="/profilo" className="font-medium underline">profilo</Link> o rifai il test.</>}
    </p>
  )
}

export default function Skill() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const loc = useLocation()
  const skill: SkillT | undefined = Object.prototype.hasOwnProperty.call(SKILL, id) ? SKILL[id as SkillId] : undefined
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)
  const livelli = useLiveQuery(leggiLivelliSkill, [], null)
  const piano = useLiveQuery(leggiPianoAttivo, [], null)
  const [test, setTest] = useState(false)
  const [erroreTest, setErroreTest] = useState('')
  const [retestato, setRetestato] = useState(false)

  useEffect(() => { window.scrollTo?.(0, 0); setRetestato(false) }, [id])

  const indietro = loc.key !== 'default'
    ? <button type="button" onClick={() => nav(-1)} className="btn-secondario min-h-[44px] pl-3 pr-4 text-sm"><IconaIndietro size={18} />Indietro</button>
    : <Link to="/esercizi?cali=1" className="btn-secondario min-h-[44px] pl-3 pr-4 text-sm"><IconaIndietro size={18} />Skill</Link>

  if (!skill) {
    return (
      <section>
        {indietro}
        <h1 className="titolo-pagina mt-5">Skill <b>non trovata</b></h1>
        <p className="mt-3 testo-2">Questa skill non esiste nell’app. Forse il link è vecchio o incompleto.</p>
        <Link to="/esercizi?cali=1" className="btn-primario mt-5">Vai al catalogo</Link>
      </section>
    )
  }

  async function salvaTest(passo: number) {
    try {
      await salvaLivelloSkill(skill!.id, passo)
      setTest(false); setErroreTest(''); setRetestato(true)
    } catch {
      setErroreTest('Non sono riuscito a salvare il livello, riprova')
    }
  }

  const caricato = livelli !== null && profilo !== null
  const salvato = livelli?.[skill.id]
  const passo = salvato === undefined ? undefined : normalizzaPasso(skill, salvato)
  const scelta = !!profilo?.skill?.includes(skill.id)
  const esclusa = profilo ? motivoSkillEsclusa(skill, profilo) : undefined
  // stessa verifica del generatore sul passo attuale (zone d'infortunio, attrezzi): la skill può essere ammessa ma il passo no
  const passoEscluso = profilo && passo !== undefined && !esclusa ? motivoPassoDettaglio(skill, passo, profilo) : undefined
  const obiettivo = (i: number) => obiettivoPasso(skill, skill.passi[i], serieNelPiano(piano, skill, skill.passi[i].esercizioId))
  const daRigenerare = !!piano && scelta && (skillDaAggiornare(piano, livelli ?? {}).includes(skill.id) || retestato)
  const n = skill.passi.length

  return (
    <article className="pb-8">
      {indietro}
      <header className="mt-4 lg:max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-wider text-slate-600">Skill di calisthenics</p>
        <h1 className="mt-1 text-[30px] font-light leading-[1.12] tracking-tight text-slate-900 lg:text-[36px]">{skill.nome}</h1>
        {skill.nomeEn !== skill.nome && <p className="mt-1 text-sm text-slate-600" lang="en">{skill.nomeEn}</p>}
        <p className="mt-3 leading-relaxed text-slate-800">{skill.descrizione}</p>
        <dl className="mt-4 flex flex-wrap gap-2 text-sm">
          <div className="vetro rounded-full px-3.5 py-1.5"><dt className="sr-only">Attrezzi</dt><dd className="text-slate-700">{testoAttrezzi(skill)}</dd></div>
          <div className="vetro rounded-full px-3.5 py-1.5"><dt className="inline text-slate-600">Livello consigliato: </dt><dd className="inline text-slate-700">{NOME_LIVELLO[skill.livelloMinimo].toLowerCase()} o superiore</dd></div>
          <div className="vetro rounded-full px-3.5 py-1.5"><dt className="sr-only">Passi</dt><dd className="text-slate-700">{n} passi</dd></div>
        </dl>
      </header>

      {/* ≥1024px: livello e regole a sinistra, scala ed esercizi a destra (l'ordine del DOM resta quello del telefono) */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <Card id="h-livello" titolo="Il tuo livello" className="lg:col-start-1 lg:row-start-1">
          {!caricato ? <p className="text-slate-600">Caricamento…</p> : (
            <>
              {passo === undefined ? (
                <p className="text-slate-800">Non hai ancora fatto il test. Indica l’ultimo passo che riesci a fare: la scheda partirà da lì.</p>
              ) : passo < 0 ? (
                <p className="text-slate-800"><span className="font-medium">Parti dalle propedeutiche</span>: il primo passo ({nomeEsercizio(skill.passi[0].esercizioId)}) non lo tieni ancora. Nella scheda trovi un esercizio di forza specifico e una propedeutica.</p>
              ) : (
                <p className="text-slate-800">
                  <span className="block text-sm text-slate-600">Passo {passo + 1} di {n}</span>
                  <span className="block text-lg font-medium text-slate-900">{nomeEsercizio(skill.passi[passo].esercizioId)}</span>
                  <span className="block text-sm text-slate-700">Obiettivo: {obiettivo(passo)}</span>
                </p>
              )}
              <button type="button" onClick={() => setTest(true)} className="btn-secondario mt-3 min-h-[44px] px-5 text-sm">
                {passo === undefined ? 'Fai il test' : 'Rifai il test'}
              </button>
              {profilo !== undefined && !scelta && <p className="mt-2 text-sm text-slate-600">Il livello resta salvato: varrà quando sceglierai la skill nel profilo.</p>}

              {!profilo ? (
                <p className="mt-4 text-sm text-slate-700">Per inserire la skill nella scheda serve il tuo profilo. <Link to="/profilo" className="font-medium text-acciaio-700 underline">Compila il profilo</Link></p>
              ) : !scelta ? (
                <p className="mt-4 text-sm text-slate-700">{skill.nome} non è tra le skill scelte nel profilo, quindi la scheda non la include. <Link to="/profilo" className="font-medium text-acciaio-700 underline">Sceglila nel profilo</Link></p>
              ) : esclusa ? (
                <p className="avviso mt-4 text-sm">{esclusa}: la scheda per ora la salta. Controlla attrezzatura e zone nel <Link to="/profilo" className="font-medium underline">profilo</Link>.</p>
              ) : passoEscluso ? (
                <AvvisoPassoEscluso nome={skill.nome} motivo={passoEscluso} />
              ) : null}

              {daRigenerare && (
                <p role="status" className="avviso mt-4 text-sm">
                  Il livello di {skill.nome} è cambiato: rigenera la scheda per applicarlo. <Link to="/scheda" className="font-medium underline">Vai alla scheda</Link>
                </p>
              )}
            </>
          )}
        </Card>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Card id="h-scala" titolo="La scala">
            <p className="text-sm text-slate-600">Dal passo più facile alla forma completa. Tocca un passo per vedere come si esegue.</p>
            <p className="mt-2 text-sm text-slate-700">Nella scheda il passo ha di solito 4 serie, 3 con due skill o quando la seduta è corta: conta il numero scritto nella scheda. Per passare al successivo devi portare tutte le serie della scheda al massimo dell’obiettivo per 2 sedute di fila.</p>
            <ol aria-label="Passi della scala" className="mt-3 space-y-2">
              {skill.passi.map((p, i) => (
                <RigaEsercizio key={p.esercizioId} id={p.esercizioId} attuale={passo === i}
                  titolo={<>{i + 1}. {nomeEsercizio(p.esercizioId)}</>}
                  dettaglio={<>Obiettivo: <span className="whitespace-nowrap">{obiettivo(i)}</span></>} />
              ))}
            </ol>
          </Card>

          <Card id="h-propedeutiche" titolo="Propedeutiche">
            <p className="text-sm text-slate-600">Preparano polsi, spalle e tendini e insegnano le posizioni chiave. Al livello di partenza sono il cuore del lavoro.</p>
            <ul className="mt-3 space-y-2">
              {skill.propedeutiche.map((e) => <RigaEsercizio key={e} id={e} titolo={nomeEsercizio(e)} />)}
            </ul>
          </Card>

          <Card id="h-potenziamento" titolo="Potenziamento">
            <p className="text-sm text-slate-600">Forza di base che rende più rapido il passaggio da un passo all’altro.</p>
            <ul className="mt-3 space-y-2">
              {skill.potenziamento.map((e) => <RigaEsercizio key={e} id={e} titolo={nomeEsercizio(e)} />)}
            </ul>
          </Card>
        </div>

        <Card id="h-regole" titolo="Come funziona nella scheda" className="lg:col-start-1 lg:row-start-2 lg:self-start">
          <ul className="list-disc space-y-2 pl-5 text-slate-800">
            <li><span className="font-medium">Test iniziale</span>: scegli l’ultimo passo che tieni almeno 5 secondi (o che fai per almeno 1 ripetizione pulita). Se non ne fai nessuno, parti dalle propedeutiche.</li>
            <li><span className="font-medium">Ordine nella seduta</span>: la skill viene per prima, a mente fresca. Prima l’attivazione, poi il passo, poi gli esercizi di forza e il potenziamento.</li>
            <li><span className="font-medium">Passo successivo</span>: te lo propongo quando, per due sedute di fila, arrivi al massimo dell’obiettivo in tutte le serie del passo nella scheda. Sei tu a decidere se accettare.</li>
            <li><span className="font-medium">Passo indietro</span>: se per due sedute di fila resti sotto il minimo, ti propongo di tornare al passo precedente. Anche qui la scelta è tua.</li>
            <li><span className="font-medium">Settimana 5</span>: è di scarico, con meno serie e nessuna proposta di cambio passo.</li>
            {BRACCIA_TESE.has(skill.id) && (
              <li><span className="font-medium">Braccia tese</span>: 2–3 sedute a settimana. Da 4 giorni in su l’app non le mette mai in sedute consecutive; con 2 o 3 giorni lascia almeno un giorno di riposo tra una seduta e l’altra. I tendini si adattano più lentamente dei muscoli.</li>
            )}
            {skill.id === 'verticale' && (
              <li><span className="font-medium">Pratica frequente</span>: la verticale migliora con sessioni brevi e spesso, per questo nelle altre sedute trovi qualche serie corta del passo.</li>
            )}
            <li><span className="font-medium">Infortuni</span>: se la skill o il passo attuale carica una zona che hai indicato nel profilo, la skill viene saltata. Un avviso nella scheda te lo dice, ti suggerisce le skill compatibili con quelle zone e adatte al tuo livello, e ti ricorda di riprenderla solo con il via libera del medico o del fisioterapista.</li>
            <li>Puoi allenare al massimo <span className="font-medium">2 skill</span> alla volta.</li>
          </ul>
        </Card>
      </div>

      <footer className="mt-6 px-1 text-xs leading-relaxed text-slate-600">
        Progressioni e dosaggi scritti con parole nostre a partire dalla pratica della ginnastica e dalle linee guida sull’allenamento della forza. <Link to="/fonti" className="font-medium text-acciaio-700 underline">Tutte le fonti</Link>
      </footer>

      {test && (
        <TestSkill skill={skill} errore={erroreTest} onChiudi={() => { setTest(false); setErroreTest('') }} onScegli={(p) => void salvaTest(p)} />
      )}
    </article>
  )
}

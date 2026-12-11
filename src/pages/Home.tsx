import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type ProfiloRecord, type SedutaLog } from '../lib/db'
import { leggiPianoAttivo } from '../lib/piano'
import { haAttrezziCali } from '../lib/skill'
import { SKILL } from '../data/calisthenics'
import { chiaveLocale, giorniConSeduta, minutiStimati, prossimaSeduta, saluto, settimanaCorrente } from '../lib/home'
import { ESERCIZI, perId } from '../data/esercizi'
import { NOME_GRUPPO } from '../data/etichette'
import type { Piano } from '../lib/generatore'
import type { Gruppo } from '../types'
import Avatar from '../components/Avatar'
import Sagoma from '../components/Sagoma'
import ScorriPerIniziare from '../components/ScorriPerIniziare'
import ImportaWatch from '../components/ImportaWatch'
import { IconaAvanti, IconaCalendario, IconaCerca, IconaChiudi, IconaOrologio } from '../components/Icone'

const fmtKg = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

/** Esercizio rappresentativo per la copertina di ogni gruppo (con riserva sul primo con immagini). */
const COPERTINE: [Gruppo, string][] = [
  ['petto', 'Pushups'], ['dorso', 'Pullups'], ['spalle', 'Dumbbell_Shoulder_Press'], ['quadricipiti', 'Barbell_Squat'],
  ['glutei', 'Barbell_Hip_Thrust'], ['femorali', 'Romanian_Deadlift'], ['bicipiti', 'Barbell_Curl'],
  ['tricipiti', 'Dips_-_Triceps_Version'], ['addome', 'Plank'], ['polpacci', 'Standing_Calf_Raises'],
]
const GRUPPI_HOME = COPERTINE.map(([g, id]) => {
  const tutti = ESERCIZI.filter((e) => e.gruppo === g)
  const img = perId.get(id)?.immagini[0] ?? tutti.find((e) => e.immagini.length > 0)?.immagini[0]
  return { g, img, n: tutti.length }
})
/** Card "Calisthenics" in coda ai gruppi: porta al catalogo filtrato, con le skill. */
const CALI_HOME = {
  img: perId.get('Muscle_Up')?.immagini[0] ?? perId.get('Pullups')?.immagini[0],
  n: ESERCIZI.filter((e) => e.calisthenics).length,
  skill: Object.keys(SKILL).length,
}
const cardGruppo = 'card-scura su-scuro solleva isolate flex h-[172px] w-[150px] flex-col justify-between p-2.5 shadow-[0_12px_28px_-14px_rgba(31,42,55,0.6)] hover:shadow-galleggia md:w-auto lg:h-[188px]'

/**
 * "Adesso" che si aggiorna quando cambia l'ora o il giorno (controllo ogni minuto e al ritorno in primo piano),
 * così saluto e settimana non restano vecchi se l'app resta aperta oltre la mezzanotte.
 */
export function useAdesso(): Date {
  const [ora, setOra] = useState(() => new Date())
  useEffect(() => {
    const aggiorna = () => setOra((prima) => {
      const n = new Date()
      return n.getHours() !== prima.getHours() || n.getDate() !== prima.getDate() || n.getMonth() !== prima.getMonth() ? n : prima
    })
    const vis = () => { if (document.visibilityState !== 'hidden') aggiorna() }
    const t = window.setInterval(aggiorna, 60_000)
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('focus', aggiorna)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vis); window.removeEventListener('focus', aggiorna) }
  }, [])
  return ora
}

function Intestazione({ profilo, adesso }: { profilo: ProfiloRecord; adesso: Date }) {
  const nome = profilo.nome?.trim()
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-[19px] font-light leading-tight text-slate-900">
          {saluto(adesso.getHours())}{nome ? <> <span className="font-semibold">{nome}</span></> : null}!
        </h1>
        <p className="text-sm text-slate-600">Bentornato</p>
      </div>
      <div className="vetro flex shrink-0 items-center gap-1 rounded-full p-1">
        <Link to="/esercizi" state={{ cerca: true }} aria-label="Cerca esercizi"
          className="flex h-11 w-11 items-center justify-center rounded-full text-slate-800 hover:bg-white/70 active:bg-white/70">
          <IconaCerca />
        </Link>
        <Link to="/profilo" aria-label="Apri il profilo" className="rounded-full"><Avatar nome={nome} size={44} /></Link>
      </div>
    </header>
  )
}

function StrisciaSettimana({ sedute, adesso }: { sedute: SedutaLog[]; adesso: Date }) {
  const giorni = useMemo(() => settimanaCorrente(adesso), [adesso])
  const fatti = useMemo(() => giorniConSeduta(sedute), [sedute])
  const lungo = (d: Date) => d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <ol aria-label="Questa settimana" className="mt-3 flex gap-1.5">
      {giorni.map((g) => {
        const fatto = fatti.has(g.chiave)
        return (
          <li key={g.chiave} aria-current={g.oggi ? 'date' : undefined}
            className={`flex flex-1 flex-col items-center gap-1.5 rounded-full pb-1.5 pt-2.5 ${g.oggi ? 'bg-acciaio-500 text-white shadow-[0_0_0_3px_rgba(255,255,255,0.75),0_8px_18px_-8px_rgba(59,82,105,0.8)]' : 'vetro text-slate-700'}`}>
            <span className="text-[13px] font-medium" aria-hidden="true">{g.sigla}</span>
            <span aria-hidden="true" className={`relative flex h-9 w-9 items-center justify-center rounded-full text-[15px] ${g.oggi ? 'bg-white/95 font-semibold text-acciaio-700' : 'bg-white/85 text-slate-800'}`}>
              {g.numero}
              {fatto && <span className={`absolute -bottom-0.5 h-1.5 w-1.5 rounded-full ${g.oggi ? 'bg-acciaio-600' : 'bg-acciaio-500'}`} />}
            </span>
            <span className="sr-only">{lungo(g.data)}{g.oggi ? ', oggi' : ''}{fatto ? ', allenamento completato' : ''}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Avviso una tantum per chi ha solo "Corpo libero": trazioni e dip ora richiedono sbarra o parallele nel profilo. */
function AvvisoCali({ profilo }: { profilo: ProfiloRecord }) {
  const visto = useLiveQuery(async () => (await db.impostazioni.get('avvisoCaliVisto'))?.valore === true, [], true)
  if (visto || !(profilo.dotazione ?? []).includes('corpo_libero') || haAttrezziCali(profilo.dotazione)) return null
  return (
    <section aria-labelledby="h-cali" className="card mt-5 flex items-start gap-3 p-4">
      <div className="min-w-0 flex-1">
        <h2 id="h-cali" className="text-base font-medium text-slate-900">Novità: calisthenics</h2>
        <p className="mt-1 text-sm text-slate-700">Ora puoi imparare skill come planche e verticale. Per le trazioni serve una sbarra: indicala nel profilo, altrimenti la scheda non le includerà.</p>
        <Link to="/profilo" className="btn-secondario mt-3 inline-flex min-h-[44px] px-4 text-sm">Scegli l’attrezzatura</Link>
      </div>
      <button type="button" aria-label="Chiudi l’avviso" onClick={() => void db.impostazioni.put({ chiave: 'avvisoCaliVisto', valore: true })}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-white/70"><IconaChiudi size={18} /></button>
    </section>
  )
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="vetro-scuro inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[13px] font-medium">{children}</span>
}

function ProssimoAllenamento({ piano, sedute }: { piano: Piano; sedute: SedutaLog[] }) {
  const nav = useNavigate()
  const { indice, settimana, inCorso, seduta } = prossimaSeduta(piano, sedute)
  if (!seduta) return <SenzaScheda />
  const img = seduta.esercizi.map((p) => perId.get(p.esercizioId)?.immagini[0]).find(Boolean)
  return (
    <section aria-labelledby="h-prossimo" className="card-scura su-scuro isolate mt-5 min-h-[248px] p-5">
      <Sagoma src={img} className="absolute inset-0 -z-10" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-notte-800/95 via-notte-800/35 to-notte-800/10" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-notte-800/75 via-notte-800/20 to-transparent" />

      <div className="flex items-start justify-between gap-2">
        <p id="h-prossimo" className="pt-1 text-[15px] text-white/85">{inCorso ? 'Allenamento in corso' : 'Prossimo allenamento'}</p>
        <span className="vetro-scuro rounded-full px-3 py-1.5 text-xs font-medium text-white/95">Giorno {indice + 1} di {piano.sedute.length}</span>
      </div>
      <h2 className="mt-3 max-w-[78%] text-[27px] font-normal leading-[1.12] tracking-tight">{seduta.nome}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip><IconaOrologio size={16} />≈ {minutiStimati(seduta)} min</Chip>
        <Chip><IconaCalendario size={16} />{settimana === 5 ? 'Scarico' : `Settimana ${settimana} di 5`}</Chip>
      </div>
      <div className="-mx-1.5 mt-5 flex items-center gap-2">
        <ScorriPerIniziare etichetta={inCorso ? 'Scorri per riprendere' : 'Scorri per iniziare'}
          dettaglio={seduta.nome} onCompleta={() => nav('/allenamento')} />
        <Link to="/scheda" className="vetro-scuro flex h-[60px] shrink-0 items-center gap-0.5 rounded-full pl-4 pr-3 text-[15px] font-medium transition-colors hover:bg-white/25">
          Scheda <IconaAvanti size={18} />
        </Link>
      </div>
    </section>
  )
}

function SenzaScheda() {
  return (
    <section aria-labelledby="h-senza" className="card-scura su-scuro isolate mt-5 p-5">
      <Sagoma src="Bodyweight_Squat/0.jpg" className="absolute inset-0 -z-10" imgClass="object-[70%_50%]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-notte-800/95 via-notte-800/70 to-notte-800/20" />
      <p className="text-[15px] text-white/85">Prossimo allenamento</p>
      <h2 id="h-senza" className="mt-3 max-w-[70%] text-[26px] font-light leading-tight">Non hai ancora una <span className="font-semibold">scheda</span>.</h2>
      <p className="mt-2 max-w-[70%] text-sm text-white/80">La creiamo dal tuo profilo: giorni, attrezzatura e obiettivo.</p>
      <Link to="/scheda" className="mt-5 inline-flex h-[56px] items-center gap-2 rounded-full bg-white/95 pl-6 pr-5 text-base font-medium text-slate-900 shadow-galleggia transition-colors hover:bg-white">
        Genera la tua scheda <IconaAvanti size={18} />
      </Link>
    </section>
  )
}

function Gruppi() {
  return (
    <section aria-labelledby="h-gruppi" className="mt-8 lg:col-span-2 lg:row-start-4 lg:mt-10">
      <div className="flex items-center justify-between">
        <h2 id="h-gruppi" className="titolo-sezione">Per gruppo muscolare</h2>
        <Link to="/esercizi" className="btn-testo text-sm text-slate-700">Vedi tutti</Link>
      </div>
      {/* telefono: carosello orizzontale; da tablet in su: griglia che va a capo */}
      <ul className="-mx-5 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 xl:grid-cols-6">
        {GRUPPI_HOME.map(({ g, img, n }) => (
          <li key={g} className="snap-start">
            <Link to={`/esercizi?gruppo=${g}`} aria-label={`${NOME_GRUPPO[g]}: ${n} esercizi`} className={cardGruppo}>
              <Sagoma src={img} className="absolute inset-0 -z-10" />
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-notte-800/95 via-notte-800/10 to-notte-800/30" />
              <span aria-hidden="true" className="vetro-scuro self-start rounded-full px-2.5 py-1 text-xs font-medium">{n} esercizi</span>
              <span aria-hidden="true" className="px-1.5 pb-1 text-[15px] font-medium leading-tight">{NOME_GRUPPO[g]}</span>
            </Link>
          </li>
        ))}
        <li className="snap-start">
          <Link to="/esercizi?cali=1" aria-label={`Calisthenics: ${CALI_HOME.n} esercizi e ${CALI_HOME.skill} skill`} className={cardGruppo}>
            <Sagoma src={CALI_HOME.img} className="absolute inset-0 -z-10" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-notte-800/95 via-notte-800/10 to-notte-800/30" />
            <span aria-hidden="true" className="vetro-scuro self-start rounded-full px-2.5 py-1 text-xs font-medium">{CALI_HOME.skill} skill</span>
            <span aria-hidden="true" className="px-1.5 pb-1 text-[15px] font-medium leading-tight">Calisthenics<span className="block text-xs font-normal text-white/80">{CALI_HOME.n} esercizi</span></span>
          </Link>
        </li>
      </ul>
    </section>
  )
}

function UltimiProgressi({ sedute, piano, adesso }: { sedute: SedutaLog[]; piano?: Piano; adesso: Date }) {
  const pesate = useLiveQuery(() => db.pesate.orderBy('data').toArray(), [], [])
  const settimana = useMemo(() => {
    const giorni = new Set(settimanaCorrente(adesso).map((g) => g.chiave))
    return sedute.filter((s) => s.completata && giorni.has(chiaveLocale(new Date(s.data)))).length
  }, [sedute, adesso])
  const ultima = pesate[pesate.length - 1]
  const delta = ultima && pesate.length > 1 ? Math.round((ultima.kg - pesate[0].kg) * 10) / 10 : null
  return (
    <section aria-labelledby="h-progressi" className="mt-7 lg:col-start-2 lg:row-start-3">
      <div className="flex items-center justify-between">
        <h2 id="h-progressi" className="titolo-sezione">Ultimi progressi</h2>
        <Link to="/progressi" className="btn-testo text-sm text-slate-700">Dettagli</Link>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-sm text-slate-600">Peso attuale</p>
          <p className="mt-1 text-[28px] font-light leading-none tracking-tight text-slate-900">{ultima ? <>{fmtKg(ultima.kg)}<span className="ml-1 text-base text-slate-600">kg</span></> : '—'}</p>
          <p className="mt-2 text-[13px] text-slate-600">
            {delta === null ? 'Una sola pesata finora' : delta === 0 ? 'Stabile dall’inizio' : `${delta > 0 ? '+' : '−'}${fmtKg(Math.abs(delta))} kg dall’inizio`}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-600">Questa settimana</p>
          <p className="mt-1 text-[28px] font-light leading-none tracking-tight text-slate-900">
            {settimana}{piano && <span className="text-base text-slate-600"> / {piano.sedute.length}</span>}
          </p>
          <p className="mt-2 text-[13px] text-slate-600">{settimana === 1 ? 'seduta completata' : 'sedute completate'}</p>
        </div>
      </div>
    </section>
  )
}

export default function Home({ profilo }: { profilo: ProfiloRecord }) {
  const piano = useLiveQuery(leggiPianoAttivo, [], null)
  const sedute = useLiveQuery(() => db.sedute.toArray(), [], null)
  const adesso = useAdesso()
  const [risultato, setRisultato] = useState(false)
  const daImportare = (sedute ?? []).some((s) => s.completata && !s.watch && adesso.getTime() - Date.parse(s.data) <= 12 * 3600_000 && Date.parse(s.data) <= adesso.getTime() + 3600_000)
  return (
    // ≥1024px: griglia a due colonne (scheda a sinistra, Watch e progressi a destra, gruppi sotto a tutta larghezza).
    // L'ordine nel DOM resta quello del telefono; su desktop la posizione è data dalla griglia.
    <div className="pb-6 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr_auto] lg:gap-x-8">
      <div className="lg:col-span-2"><Intestazione profilo={profilo} adesso={adesso} /></div>
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-2">
        <div className="mt-7 flex items-center justify-between">
          <h2 className="titolo-sezione">La tua scheda</h2>
          <Link to="/scheda" aria-label="Apri la scheda completa" className="vetro flex h-11 w-11 items-center justify-center rounded-full text-slate-800 transition-colors hover:bg-white/85">
            <IconaCalendario size={20} />
          </Link>
        </div>
        <StrisciaSettimana sedute={sedute ?? []} adesso={adesso} />
        {piano === null || sedute === null
          ? <div className="card-scura mt-5 h-[248px]" aria-busy="true" />
          : piano ? <ProssimoAllenamento piano={piano} sedute={sedute} /> : <SenzaScheda />}
        <AvvisoCali profilo={profilo} />
      </div>
      {(daImportare || risultato) && (
        <div className="lg:col-start-2 lg:row-start-2 lg:pt-2">
          <ImportaWatch onAvvio={() => setRisultato(true)} onChiudi={() => setRisultato(false)} />
        </div>
      )}
      <Gruppi />
      <UltimiProgressi sedute={sedute ?? []} piano={piano ?? undefined} adesso={adesso} />
    </div>
  )
}

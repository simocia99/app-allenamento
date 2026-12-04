import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, salvaProfilo } from '../lib/db'
import { bmi, bmr, tdee, obiettivoCalorico, categoriaBmi, validaProfilo } from '../lib/calcoli'
import { parseDecimale } from '../lib/numeri'
import type { Attivita, Dotazione, Livello, Obiettivo, Profilo as ProfiloT, Zona } from '../types'

const OBIETTIVI: [Obiettivo, string][] = [['massa', 'Aumentare massa'], ['dimagrimento', 'Dimagrire'], ['ricomposizione', 'Ricomposizione'], ['forza', 'Forza']]
const LIVELLI: [Livello, string][] = [['principiante', 'Principiante'], ['intermedio', 'Intermedio'], ['avanzato', 'Avanzato']]
const DOTAZIONI: [Dotazione, string][] = [['palestra', 'Palestra completa'], ['manubri', 'Manubri e panca'], ['corpo_libero', 'Corpo libero'], ['elastici', 'Elastici'], ['kettlebell', 'Kettlebell']]
const ZONE: [Zona, string][] = [['spalla', 'Spalla'], ['gomito', 'Gomito'], ['polso', 'Polso'], ['schiena_bassa', 'Schiena bassa'], ['anca', 'Anca'], ['ginocchio', 'Ginocchio'], ['caviglia', 'Caviglia'], ['collo', 'Collo']]
const ATTIVITA: [Attivita, string][] = [['sedentario', 'Sedentario (lavoro da scrivania)'], ['leggero', 'Leggero (1–3 giorni di sport)'], ['moderato', 'Moderato (3–5 giorni)'], ['attivo', 'Attivo (6–7 giorni)'], ['molto_attivo', 'Molto attivo (lavoro fisico + sport)']]

const input = 'mt-1 block min-h-[48px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-lg text-zinc-100 focus:border-orange-400 focus:outline-none'
const label = 'block text-sm font-medium text-zinc-300'

const virgola = (n: number) => String(n).replace('.', ',')

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]
}

interface Bozza { sesso?: 'M' | 'F'; eta: string; altezzaCm: string; pesoKg: string; obiettivo?: Obiettivo; esperienza?: Livello; giorni: string; durataMin: string; dotazione: Dotazione[]; infortuni: Zona[]; attivita?: Attivita }
const vuota: Bozza = { eta: '', altezzaCm: '', pesoKg: '', giorni: '3', durataMin: '60', dotazione: [], infortuni: [] }

function aProfilo(b: Bozza): Partial<ProfiloT> {
  const n = (s: string) => (s.trim() === '' ? undefined : Number(s))
  // accetta "80,5" e "80.5"; testo non numerico → NaN così la validazione lo segnala
  const dec = (s: string) => (s.trim() === '' ? undefined : parseDecimale(s) ?? NaN)
  return { sesso: b.sesso, eta: n(b.eta), altezzaCm: dec(b.altezzaCm), pesoKg: dec(b.pesoKg), obiettivo: b.obiettivo, esperienza: b.esperienza, giorni: n(b.giorni) as ProfiloT['giorni'], durataMin: n(b.durataMin), dotazione: b.dotazione, infortuni: b.infortuni, attivita: b.attivita }
}

function Scelta<T extends string>({ opzioni, valore, onChange, nome }: { opzioni: [T, string][]; valore?: T; onChange: (v: T) => void; nome: string }) {
  return (
    <div role="radiogroup" aria-label={nome} className="mt-1 flex flex-wrap gap-2">
      {opzioni.map(([v, t]) => (
        <button key={v} type="button" role="radio" aria-checked={valore === v} onClick={() => onChange(v)}
          className={`min-h-[48px] rounded-lg border px-4 text-base font-medium ${valore === v ? 'border-orange-400 bg-orange-400 text-zinc-950' : 'border-zinc-700 bg-zinc-900 text-zinc-200'}`}>{t}</button>
      ))}
    </div>
  )
}

function Check<T extends string>({ opzioni, valori, onChange }: { opzioni: [T, string][]; valori: T[]; onChange: (v: T[]) => void }) {
  return (
    <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {opzioni.map(([v, t]) => (
        <label key={v} className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-base text-zinc-100">
          <input type="checkbox" className="h-6 w-6 accent-orange-400" checked={valori.includes(v)} onChange={() => onChange(toggle(valori, v))} />
          {t}
        </label>
      ))}
    </div>
  )
}

function Card({ titolo, valore, sub }: { titolo: string; valore: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <p className="text-sm text-zinc-400">{titolo}</p>
      <p className="mt-1 text-2xl font-bold text-orange-400">{valore}</p>
      {sub && <p className="text-sm text-zinc-300">{sub}</p>}
    </div>
  )
}

export default function Profilo() {
  const salvato = useLiveQuery(() => db.profilo.get('me'), [], null)
  const [bozza, setBozza] = useState<Bozza>(vuota)
  const [tentato, setTentato] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (salvato) {
      setBozza({ sesso: salvato.sesso, eta: String(salvato.eta), altezzaCm: virgola(salvato.altezzaCm), pesoKg: virgola(salvato.pesoKg), obiettivo: salvato.obiettivo, esperienza: salvato.esperienza, giorni: String(salvato.giorni), durataMin: String(salvato.durataMin), dotazione: salvato.dotazione, infortuni: salvato.infortuni, attivita: salvato.attivita })
    }
  }, [salvato])

  const set = <K extends keyof Bozza>(k: K, v: Bozza[K]) => { setBozza(b => ({ ...b, [k]: v })); setMsg('') }
  const errori = validaProfilo(aProfilo(bozza))

  async function onSalva(e: React.FormEvent) {
    e.preventDefault()
    setTentato(true)
    if (errori.length > 0) return
    await salvaProfilo(aProfilo(bozza) as ProfiloT)
    setMsg('Profilo salvato.')
  }

  const p = salvato ?? undefined
  const ob = p ? obiettivoCalorico(p) : undefined

  return (
    <section className="pb-8">
      <h1 className="text-2xl font-bold text-orange-400">Profilo</h1>
      <Link to="/impostazioni" className="mt-2 inline-flex min-h-[44px] items-center text-base text-orange-400 underline">Impostazioni e offline</Link>

      {p && ob && (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-3">
            <Card titolo="BMI" valore={String(bmi(p.pesoKg, p.altezzaCm))} sub={categoriaBmi(bmi(p.pesoKg, p.altezzaCm)) + ' (OMS)'} />
            <Card titolo="BMR" valore={`${Math.round(bmr(p))} kcal`} />
            <Card titolo="TDEE" valore={`${Math.round(tdee(p))} kcal`} />
            <Card titolo="Calorie obiettivo" valore={`${ob.kcal} kcal`} />
            <Card titolo="Proteine" valore={`${ob.proteineG} g/giorno`} />
          </div>
          <p className="mt-3 text-sm text-zinc-400">Stime indicative, non sostituiscono il parere di un medico o nutrizionista. {ob.nota}</p>
        </div>
      )}

      <form onSubmit={onSalva} noValidate className="mt-6 space-y-5">
        <div><span className={label}>Sesso</span>
          <Scelta nome="Sesso" opzioni={[['M', 'Maschio'], ['F', 'Femmina']]} valore={bozza.sesso} onChange={v => set('sesso', v)} /></div>
        <div><label className={label} htmlFor="eta">Età</label>
          <input id="eta" className={input} type="number" inputMode="numeric" value={bozza.eta} onChange={e => set('eta', e.target.value)} /></div>
        <div><label className={label} htmlFor="alt">Altezza (cm)</label>
          <input id="alt" className={input} type="text" inputMode="decimal" autoComplete="off" value={bozza.altezzaCm} onChange={e => set('altezzaCm', e.target.value)} /></div>
        <div><label className={label} htmlFor="peso">Peso (kg)</label>
          <input id="peso" className={input} type="text" inputMode="decimal" autoComplete="off" value={bozza.pesoKg} onChange={e => set('pesoKg', e.target.value)} /></div>
        <div><span className={label}>Obiettivo</span>
          <Scelta nome="Obiettivo" opzioni={OBIETTIVI} valore={bozza.obiettivo} onChange={v => set('obiettivo', v)} /></div>
        <div><span className={label}>Esperienza</span>
          <Scelta nome="Esperienza" opzioni={LIVELLI} valore={bozza.esperienza} onChange={v => set('esperienza', v)} /></div>
        <div><span className={label}>Giorni a settimana</span>
          <Scelta nome="Giorni a settimana" opzioni={['2', '3', '4', '5', '6'].map(g => [g, g] as [string, string])} valore={bozza.giorni} onChange={v => set('giorni', v)} /></div>
        <div><label className={label} htmlFor="dur">Durata seduta (minuti)</label>
          <input id="dur" className={input} type="number" inputMode="numeric" value={bozza.durataMin} onChange={e => set('durataMin', e.target.value)} /></div>
        <div><span className={label}>Attrezzatura disponibile</span>
          <Check opzioni={DOTAZIONI} valori={bozza.dotazione} onChange={v => set('dotazione', v)} /></div>
        <div><span className={label}>Infortuni o zone da proteggere</span>
          <Check opzioni={ZONE} valori={bozza.infortuni} onChange={v => set('infortuni', v)} /></div>
        <div><label className={label} htmlFor="att">Livello di attività quotidiana</label>
          <select id="att" className={input} value={bozza.attivita ?? ''} onChange={e => set('attivita', (e.target.value || undefined) as Attivita | undefined)}>
            <option value="">Seleziona…</option>
            {ATTIVITA.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select></div>

        {tentato && errori.length > 0 && (
          <ul role="alert" className="space-y-1 rounded-lg border border-red-500 bg-red-950 p-3 text-sm text-red-200">
            {errori.map(m => <li key={m}>{m}</li>)}
          </ul>
        )}
        {msg && <p role="status" className="text-green-400">{msg}</p>}
        <button type="submit" disabled={tentato && errori.length > 0}
          className="min-h-[48px] w-full rounded-lg bg-orange-400 px-4 text-lg font-bold text-zinc-950 disabled:opacity-50">Salva profilo</button>
      </form>
    </section>
  )
}

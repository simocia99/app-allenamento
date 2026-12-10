import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, salvaProfilo } from '../lib/db'
import { bmi, bmr, tdee, obiettivoCalorico, categoriaBmi, validaProfilo } from '../lib/calcoli'
import { parseDecimale } from '../lib/numeri'
import { aDataUrl, ridimensiona } from '../lib/foto'
import Avatar from '../components/Avatar'
import { IconaFoto, IconaIngranaggio } from '../components/Icone'
import TestSkill from '../components/TestSkill'
import { SKILL } from '../data/calisthenics'
import { MAX_SKILL, haAttrezziCali, type LivelliSkill, leggiLivelliSkill, passoCorrente, salvaLivelloSkill, skillDisponibili } from '../lib/skill'
import type { Attivita, Dotazione, Livello, Obiettivo, Profilo as ProfiloT, SkillId, Zona } from '../types'

const OBIETTIVI: [Obiettivo, string][] = [['massa', 'Aumentare massa'], ['dimagrimento', 'Dimagrire'], ['ricomposizione', 'Ricomposizione'], ['forza', 'Forza']]
const LIVELLI: [Livello, string][] = [['principiante', 'Principiante'], ['intermedio', 'Intermedio'], ['avanzato', 'Avanzato']]
const DOTAZIONI: [Dotazione, string][] = [['palestra', 'Palestra completa'], ['manubri', 'Manubri e panca'], ['corpo_libero', 'Corpo libero'], ['elastici', 'Elastici'], ['kettlebell', 'Kettlebell'], ['sbarra', 'Sbarra per trazioni'], ['parallele', 'Parallele'], ['paralleline', 'Paralleline'], ['anelli', 'Anelli']]
const ZONE: [Zona, string][] = [['spalla', 'Spalla'], ['gomito', 'Gomito'], ['polso', 'Polso'], ['schiena_bassa', 'Schiena bassa'], ['anca', 'Anca'], ['ginocchio', 'Ginocchio'], ['caviglia', 'Caviglia'], ['collo', 'Collo']]
const ATTIVITA: [Attivita, string][] = [['sedentario', 'Sedentario (lavoro da scrivania)'], ['leggero', 'Leggero (1–3 giorni di sport)'], ['moderato', 'Moderato (3–5 giorni)'], ['attivo', 'Attivo (6–7 giorni)'], ['molto_attivo', 'Molto attivo (lavoro fisico + sport)']]

const input = 'campo mt-1.5'
const label = 'campo-label'

const virgola = (n: number) => String(n).replace('.', ',')

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]
}

interface Bozza { nome: string; sesso?: 'M' | 'F'; eta: string; altezzaCm: string; pesoKg: string; obiettivo?: Obiettivo; esperienza?: Livello; giorni: string; durataMin: string; dotazione: Dotazione[]; infortuni: Zona[]; skill: SkillId[]; attivita?: Attivita }
const vuota: Bozza = { nome: '', eta: '', altezzaCm: '', pesoKg: '', giorni: '3', durataMin: '60', dotazione: [], infortuni: [], skill: [] }

function aProfilo(b: Bozza): Partial<ProfiloT> {
  const n = (s: string) => (s.trim() === '' ? undefined : Number(s))
  // accetta "80,5" e "80.5"; testo non numerico → NaN così la validazione lo segnala
  const dec = (s: string) => (s.trim() === '' ? undefined : parseDecimale(s) ?? NaN)
  const nome = b.nome.trim().slice(0, 40)
  return { ...(nome ? { nome } : {}), sesso: b.sesso, eta: n(b.eta), altezzaCm: dec(b.altezzaCm), pesoKg: dec(b.pesoKg), obiettivo: b.obiettivo, esperienza: b.esperienza, giorni: n(b.giorni) as ProfiloT['giorni'], durataMin: n(b.durataMin), dotazione: b.dotazione, infortuni: b.infortuni, skill: b.skill, attivita: b.attivita }
}

function Scelta<T extends string>({ opzioni, valore, onChange, nome }: { opzioni: [T, string][]; valore?: T; onChange: (v: T) => void; nome: string }) {
  return (
    <div role="radiogroup" aria-label={nome} className="mt-1 flex flex-wrap gap-2">
      {opzioni.map(([v, t]) => (
        <button key={v} type="button" role="radio" aria-checked={valore === v} onClick={() => onChange(v)}
          className={`min-h-[48px] px-5 text-base ${valore === v ? 'chip-on' : 'chip-off'}`}>{t}</button>
      ))}
    </div>
  )
}

function Check<T extends string>({ opzioni, valori, onChange }: { opzioni: [T, string][]; valori: T[]; onChange: (v: T[]) => void }) {
  return (
    <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {opzioni.map(([v, t]) => (
        <label key={v} className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-2xl px-4 text-base transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-notte-700 ${valori.includes(v) ? 'border border-acciaio-400 bg-acciaio-100/90 text-slate-900' : 'vetro text-slate-800'}`}>
          <input type="checkbox" className="h-5 w-5 accent-acciaio-600" checked={valori.includes(v)} onChange={() => onChange(toggle(valori, v))} />
          {t}
        </label>
      ))}
    </div>
  )
}

function Card({ titolo, valore, sub }: { titolo: string; valore: string; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-600">{titolo}</p>
      <p className="mt-1 text-[24px] font-light leading-tight tracking-tight text-slate-900">{valore}</p>
      {sub && <p className="mt-0.5 text-sm text-slate-600">{sub}</p>}
    </div>
  )
}

export default function Profilo() {
  const salvato = useLiveQuery(() => db.profilo.get('me'), [], null)
  const nav = useNavigate()
  const [bozza, setBozza] = useState<Bozza>(vuota)
  const [tentato, setTentato] = useState(false)
  const [msg, setMsg] = useState('')
  const livelli = useLiveQuery(leggiLivelliSkill, [], {} as LivelliSkill)
  const [test, setTest] = useState<{ id: SkillId; nuova: boolean } | null>(null)
  const [erroreTest, setErroreTest] = useState('')

  useEffect(() => {
    if (salvato) {
      setBozza({ nome: salvato.nome ?? '', sesso: salvato.sesso, eta: String(salvato.eta), altezzaCm: virgola(salvato.altezzaCm), pesoKg: virgola(salvato.pesoKg), obiettivo: salvato.obiettivo, esperienza: salvato.esperienza, giorni: String(salvato.giorni), durataMin: String(salvato.durataMin), dotazione: salvato.dotazione, infortuni: salvato.infortuni, skill: salvato.skill ?? [], attivita: salvato.attivita })
    }
  }, [salvato])

  const set = <K extends keyof Bozza>(k: K, v: Bozza[K]) => { setBozza(b => ({ ...b, [k]: v })); setMsg('') }
  const errori = validaProfilo(aProfilo(bozza))
  const disponibili = skillDisponibili(aProfilo(bozza) as ProfiloT)
  const senzaSbarra = bozza.dotazione.includes('corpo_libero') && !haAttrezziCali(bozza.dotazione)

  function scegliSkill(id: SkillId) {
    if (bozza.skill.includes(id)) { set('skill', bozza.skill.filter(x => x !== id)); return } // il livello salvato resta
    set('skill', [...bozza.skill, id])
    if (livelli[id] === undefined) setTest({ id, nuova: true })
  }
  function chiudiTest() {
    // test annullato su una skill appena scelta e mai testata: la si toglie
    if (test?.nuova && livelli[test.id] === undefined) set('skill', bozza.skill.filter(x => x !== test.id))
    setTest(null); setErroreTest('')
  }
  async function salvaTest(passo: number) {
    if (!test) return
    try { await salvaLivelloSkill(test.id, passo); setTest(null); setErroreTest('') }
    catch { setErroreTest('Non sono riuscito a salvare il livello, riprova') }
  }

  async function onSalva(e: React.FormEvent) {
    e.preventDefault()
    setTentato(true)
    if (errori.length > 0) return
    // letto dal db (non dallo stato live, che può essere ancora in caricamento)
    const primo = !(await db.profilo.get('me'))
    await salvaProfilo(aProfilo(bozza) as ProfiloT)
    setMsg('Profilo salvato.')
    // primo salvataggio dal benvenuto: si va alla Home
    if (primo) nav('/')
  }

  const p = salvato ?? undefined
  const ob = p ? obiettivoCalorico(p) : undefined

  return (
    <section className="mx-auto max-w-[720px] pb-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="titolo-pagina">{salvato ? <>Il tuo <b>profilo</b></> : <>Parlaci di <b>te</b></>}</h1>
        <Link to="/impostazioni" aria-label="Impostazioni e offline" className="vetro flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-800 transition-colors hover:bg-white/85">
          <IconaIngranaggio size={20} />
        </Link>
      </div>
      {!salvato && <p className="mt-2 testo-2">Bastano un paio di minuti: da qui nasce la tua scheda.</p>}

      <FotoProfilo nome={bozza.nome.trim() || salvato?.nome} />

      {p && ob && (
        <div className="mt-6">
          <div className="grid grid-cols-2 gap-3">
            <Card titolo="BMI" valore={String(bmi(p.pesoKg, p.altezzaCm)).replace('.', ',')} sub={categoriaBmi(bmi(p.pesoKg, p.altezzaCm)) + ' (OMS)'} />
            <Card titolo="BMR" valore={`${Math.round(bmr(p))} kcal`} />
            <Card titolo="TDEE" valore={`${Math.round(tdee(p))} kcal`} />
            <Card titolo="Calorie obiettivo" valore={`${ob.kcal} kcal`} />
            <Card titolo="Proteine" valore={`${ob.proteineG} g/giorno`} />
          </div>
          <p className="mt-3 text-sm text-slate-600">Stime indicative, non sostituiscono il parere di un medico o nutrizionista. {ob.nota}</p>
        </div>
      )}

      <form onSubmit={onSalva} noValidate className="card mt-6 space-y-6 p-5">
        <div><label className={label} htmlFor="nome">Come ti chiami?</label>
          <input id="nome" className={input} type="text" autoComplete="given-name" maxLength={40} placeholder="Facoltativo" value={bozza.nome} onChange={e => set('nome', e.target.value)} /></div>
        <div><span className={label}>Sesso</span>
          <Scelta nome="Sesso" opzioni={[['M', 'Maschio'], ['F', 'Femmina']]} valore={bozza.sesso} onChange={v => set('sesso', v)} /></div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className={label} htmlFor="eta">Età</label>
            <input id="eta" className={input} type="number" inputMode="numeric" value={bozza.eta} onChange={e => set('eta', e.target.value)} /></div>
          <div><label className={label} htmlFor="alt">Altezza (cm)</label>
            <input id="alt" className={input} type="text" inputMode="decimal" autoComplete="off" value={bozza.altezzaCm} onChange={e => set('altezzaCm', e.target.value)} /></div>
          <div><label className={label} htmlFor="peso">Peso (kg)</label>
            <input id="peso" className={input} type="text" inputMode="decimal" autoComplete="off" value={bozza.pesoKg} onChange={e => set('pesoKg', e.target.value)} /></div>
        </div>
        <div><span className={label}>Obiettivo</span>
          <Scelta nome="Obiettivo" opzioni={OBIETTIVI} valore={bozza.obiettivo} onChange={v => set('obiettivo', v)} /></div>
        <div><span className={label}>Esperienza</span>
          <Scelta nome="Esperienza" opzioni={LIVELLI} valore={bozza.esperienza} onChange={v => set('esperienza', v)} /></div>
        <div><span className={label}>Giorni a settimana</span>
          <Scelta nome="Giorni a settimana" opzioni={['2', '3', '4', '5', '6'].map(g => [g, g] as [string, string])} valore={bozza.giorni} onChange={v => set('giorni', v)} /></div>
        <div><label className={label} htmlFor="dur">Durata seduta (minuti)</label>
          <input id="dur" className={input} type="number" inputMode="numeric" value={bozza.durataMin} onChange={e => set('durataMin', e.target.value)} /></div>
        <div><span className={label}>Attrezzatura disponibile</span>
          <Check opzioni={DOTAZIONI} valori={bozza.dotazione} onChange={v => set('dotazione', v)} />
          {senzaSbarra && <p className="mt-2 text-sm text-slate-700">Hai una sbarra per le trazioni? Selezionala: altrimenti la scheda non potrà includere trazioni.</p>}</div>
        <div><span className={label}>Infortuni o zone da proteggere</span>
          <Check opzioni={ZONE} valori={bozza.infortuni} onChange={v => set('infortuni', v)} /></div>
        <fieldset>
          <legend className={label}>Skill da imparare</legend>
          <p className="mt-1 text-sm text-slate-700">Facoltativo: scegli al massimo 2 skill di calisthenics da inserire nella scheda.</p>
          <ul className="mt-2 grid grid-cols-1 gap-2">
            {disponibili.map(({ skill, motivo }) => {
              const scelta = bozza.skill.includes(skill.id)
              const pieno = !scelta && bozza.skill.length >= MAX_SKILL
              const disabilitata = !scelta && (!!motivo || pieno)
              const passo = passoCorrente(skill.id, livelli[skill.id])
              const idNote = `skill-${skill.id}-note`
              return (
                <li key={skill.id} className={`rounded-2xl px-4 py-2 ${scelta ? 'border border-acciaio-400 bg-acciaio-100/90 text-slate-900' : 'vetro text-slate-800'} ${disabilitata ? 'opacity-70' : ''}`}>
                  <label className={`flex min-h-[48px] items-center gap-3 text-base has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-notte-700 ${disabilitata ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input type="checkbox" className="h-5 w-5 accent-acciaio-600" checked={scelta} disabled={disabilitata} aria-describedby={idNote} onChange={() => scegliSkill(skill.id)} />
                    <span className="flex-1"><span className="font-medium">{skill.nome}</span> <span className="text-sm text-slate-600">({skill.nomeEn})</span></span>
                  </label>
                  <p id={idNote} className="pb-1 pl-8 text-sm text-slate-700">
                    {motivo ?? (pieno ? 'Puoi scegliere al massimo 2 skill' : SKILL[skill.id].descrizione.split('. ')[0].replace(/\.$/, '') + '.')}
                    {scelta && motivo ? ' (non verrà inserita nella scheda)' : ''}
                  </p>
                  {passo && (
                    <p className="flex flex-wrap items-center gap-x-2 pb-1 pl-8 text-sm text-slate-800">
                      <span>Livello attuale: <b>{passo}</b></span>
                      <button type="button" onClick={() => setTest({ id: skill.id, nuova: false })} aria-label={`Rifai il test: ${skill.nome}`} className="btn-testo min-h-[44px] px-2 text-sm underline">Rifai il test</button>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          {bozza.skill.length >= MAX_SKILL && <p className="mt-2 text-sm text-slate-700" role="status">Puoi scegliere al massimo 2 skill</p>}
        </fieldset>
        <div><label className={label} htmlFor="att">Livello di attività quotidiana</label>
          <select id="att" className={input} value={bozza.attivita ?? ''} onChange={e => set('attivita', (e.target.value || undefined) as Attivita | undefined)}>
            <option value="">Seleziona…</option>
            {ATTIVITA.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select></div>

        {tentato && errori.length > 0 && (
          <ul role="alert" className="errore space-y-1 text-sm">
            {errori.map(m => <li key={m}>{m}</li>)}
          </ul>
        )}
        {msg && <p role="status" className="font-medium text-emerald-700">{msg}</p>}
        <button type="submit" disabled={tentato && errori.length > 0} className="btn-primario h-[56px] w-full text-[17px]">Salva profilo</button>
      </form>
      {test && (
        <TestSkill skill={SKILL[test.id]} onChiudi={chiudiTest} errore={erroreTest} onScegli={(passo) => void salvaTest(passo)} />
      )}
    </section>
  )
}

/** Foto profilo facoltativa: ridotta a 256 px e salvata come data URL in impostazioni 'avatar'. */
function FotoProfilo({ nome }: { nome?: string }) {
  const presente = useLiveQuery(async () => typeof (await db.impostazioni.get('avatar'))?.valore === 'string', [], false)
  const [err, setErr] = useState('')
  const [occupato, setOccupato] = useState(false)
  async function scegli(f: File | undefined) {
    if (!f) return
    setErr(''); setOccupato(true)
    try {
      const url = await aDataUrl(await ridimensiona(f, 256))
      await db.impostazioni.put({ chiave: 'avatar', valore: url })
    } catch (e) { setErr(e instanceof Error ? e.message : 'Impossibile salvare la foto') }
    finally { setOccupato(false) }
  }
  return (
    <div className="card mt-5 flex items-center gap-4 p-4">
      <Avatar nome={nome} size={64} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-slate-900">{nome || 'Foto profilo'}</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <label className={`btn-secondario min-h-[44px] cursor-pointer px-4 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-notte-700 ${occupato ? 'opacity-50' : ''}`}>
            <IconaFoto size={18} />{occupato ? 'Salvataggio…' : presente ? 'Cambia foto' : 'Scegli foto'}
            <input type="file" accept="image/*" className="sr-only" disabled={occupato}
              onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void scegli(f) }} />
          </label>
          {presente && <button type="button" onClick={() => void db.impostazioni.delete('avatar')} className="btn-testo px-2 text-sm">Rimuovi</button>}
        </div>
        {err && <p role="alert" className="mt-1 text-sm text-red-700">{err}</p>}
      </div>
    </div>
  )
}

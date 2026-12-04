import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db, type SedutaLog } from '../lib/db'
import { importaWatch, parseWatch } from '../lib/watch'

type Stato =
  | { t: 'riposo' }
  | { t: 'ok'; righe: string[] }
  | { t: 'errore'; testo: string }
  | { t: 'scegli'; testo: string; voci: { s: SedutaLog; nome?: string }[] }

const fmtNum = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })
const quando = (iso: string) => new Date(iso).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function ImportaWatch({ variante = 'card', onAvvio, onImportato, onChiudi }: { variante?: 'card' | 'compatto'; onAvvio?: () => void; onImportato?: () => void; onChiudi?: () => void }) {
  const [stato, setStato] = useState<Stato>({ t: 'riposo' })
  const [testo, setTesto] = useState('')
  const [manuale, setManuale] = useState(false)
  const [occupato, setOccupato] = useState(false)

  async function esegui(t: string, sedutaId?: string) {
    setOccupato(true)
    onAvvio?.()
    try {
      const e = await importaWatch(t, { sedutaId })
      if ('scegli' in e) {
        const piani = await db.piani.toArray()
        setStato({ t: 'scegli', testo: t, voci: e.scegli.map((s) => ({ s, nome: piani.find((p) => p.id === s.pianoId)?.sedute[s.indiceSeduta]?.nome })) })
        return
      }
      if (!e.ok) { setStato({ t: 'errore', testo: e.errore }); return }
      const w = (await db.sedute.get(e.sedutaId))?.watch
      const parti: string[] = []
      if (w?.fcMedia != null) parti.push(`Battito medio ${Math.round(w.fcMedia)} bpm`)
      if (w?.fcMax != null) parti.push(`max ${Math.round(w.fcMax)}`)
      if (w?.kcal != null) parti.push(`${Math.round(w.kcal)} kcal`)
      const righe = [parti.length ? parti.join(' · ') : 'Dati importati.']
      if (e.pesoAggiunto) {
        const r = parseWatch(t)
        if (r.ok && r.dati.peso !== null) righe.push(`Peso aggiornato: ${fmtNum(r.dati.peso)} kg`)
      }
      setStato({ t: 'ok', righe })
      setTesto('')
      setManuale(false)
      onImportato?.()
    } catch {
      setStato({ t: 'errore', testo: 'Importazione non riuscita: riprova.' })
    } finally {
      setOccupato(false)
    }
  }

  async function dagliAppunti() {
    let t: string | null = null
    try {
      if (typeof navigator.clipboard?.readText === 'function') t = await navigator.clipboard.readText()
    } catch { t = null }
    if (t === null) { setManuale(true); setStato({ t: 'riposo' }); return }
    await esegui(t)
  }

  const compatto = variante === 'compatto'
  return (
    <section aria-labelledby="h-watch" className={`${compatto ? 'vetro mt-5 rounded-[28px] p-4' : 'card mt-5'}`}>
      <h2 id="h-watch" className="titolo-sezione">Hai finito con il Watch?</h2>
      <p className="mt-1 text-sm text-slate-700">Dopo l’allenamento il Comando copia i dati: qui li importi con un tocco.</p>
      <button type="button" className="btn-primario mt-3 w-full" disabled={occupato} onClick={() => void dagliAppunti()}>Importa dati dal Watch</button>

      {manuale && stato.t !== 'ok' && (
        <div className="mt-3">
          <label htmlFor="watch-testo" className="campo-label">Incolla qui il testo del Comando</label>
          <textarea id="watch-testo" className="campo mt-1 min-h-[120px] py-3 text-base" value={testo} onChange={(e) => setTesto(e.target.value)} />
          <button type="button" className="btn-secondario mt-2 w-full" disabled={occupato || testo.trim() === ''} onClick={() => void esegui(testo)}>Importa</button>
        </div>
      )}
      {stato.t === 'ok' && (
        <div role="status" className="mt-3 text-slate-900">
          {stato.righe.map((r) => <p key={r}>{r}</p>)}
          {onChiudi && <button type="button" className="btn-secondario mt-3" onClick={onChiudi}>Fatto</button>}
        </div>
      )}
      {stato.t === 'errore' && <p role="alert" className="errore mt-3 text-sm font-medium">{stato.testo}</p>}
      {stato.t === 'scegli' && (
        <div className="mt-3">
          {stato.voci.length === 0 ? <p className="text-sm text-slate-800">Nessuna seduta completata da collegare. Registra prima un allenamento.</p> : <>
          <p className="text-sm text-slate-800">Non trovo l’allenamento giusto: scegli a quale seduta collegare i dati.</p>
          <ul className="mt-2 space-y-2">
            {stato.voci.map(({ s, nome }) => (
              <li key={s.id}>
                <button type="button" className="btn-secondario w-full justify-start text-left" disabled={occupato} onClick={() => void esegui(stato.testo, s.id)}>
                  {quando(s.data)}{nome ? ` · ${nome}` : ''}
                </button>
              </li>
            ))}
          </ul></>}
          <button type="button" className="btn-testo mt-2" onClick={() => setStato({ t: 'riposo' })}>Annulla</button>
        </div>
      )}

      <Link to="/guida-watch" className="btn-testo mt-2 text-sm">Come si configura</Link>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { parseWatch, ESEMPIO_WATCH } from '../lib/watch'
import { pianoAttivo, immaginiDelPiano, scaricaImmagini, tutteLeImmagini } from '../lib/offline'

const btn = 'btn-primario w-full'

function mb(n?: number) {
  return n === undefined ? '—' : `${(n / 1024 / 1024).toFixed(1)} MB`
}

export default function Impostazioni() {
  const [prog, setProg] = useState<{ fatti: number; totale: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [stima, setStima] = useState<{ usage?: number; quota?: number }>({})
  const [persistente, setPersistente] = useState<boolean | undefined>()
  const [prova, setProva] = useState<string[] | null>(null)
  const ac = useRef<AbortController | null>(null)

  async function aggiornaStima() {
    try {
      const e = await navigator.storage?.estimate?.()
      setStima({ usage: e?.usage, quota: e?.quota })
      setPersistente(await navigator.storage?.persisted?.())
    } catch { /* non disponibile */ }
  }
  useEffect(() => { void aggiornaStima(); return () => ac.current?.abort() }, [])

  async function avvia(paths: string[]) {
    if (paths.length === 0) { setMsg('Nessuna immagine da scaricare.'); return }
    const c = new AbortController()
    ac.current = c
    setMsg('')
    setProg({ fatti: 0, totale: paths.length })
    const r = await scaricaImmagini(paths, (fatti, totale) => setProg({ fatti, totale }), c.signal)
    setProg(null)
    ac.current = null
    setMsg(r.spazioEsaurito ? 'Spazio di archiviazione esaurito: libera spazio o scarica solo la tua scheda' : c.signal.aborted ? `Download annullato (${r.ok} immagini salvate).` : r.errori > 0 ? `Fatto: ${r.ok} salvate, ${r.errori} non scaricate (riprova più tardi).` : `Fatto: ${r.ok} immagini salvate per l’uso offline.`)
    void aggiornaStima()
  }

  async function scaricaScheda() {
    const piano = await pianoAttivo()
    if (!piano) { setMsg('Non hai ancora una scheda attiva.'); return }
    await avvia(immaginiDelPiano(piano))
  }

  const occupato = prog !== null
  return (
    <section className="mx-auto max-w-[720px] pb-8">
      <h1 className="titolo-pagina">Impostazioni e <b>offline</b></h1>
      <p className="mt-3 testo-2">Le immagini si salvano anche quando le apri. Qui puoi scaricarle in anticipo (serve connessione).</p>

      <div className="mt-5 space-y-3">
        <button type="button" className={btn} disabled={occupato} onClick={() => void scaricaScheda()}>Scarica la mia scheda per offline</button>
        <button type="button" className={btn} disabled={occupato} onClick={() => void avvia(tutteLeImmagini())}>Scarica tutto il catalogo (≈1700 immagini)</button>
      </div>

      {prog && (
        <div className="mt-4" role="status">
          <progress className="h-2.5 w-full overflow-hidden rounded-full accent-acciaio-600" max={prog.totale} value={prog.fatti} aria-label="Avanzamento download" />
          <p className="mt-1 text-sm text-slate-700">{prog.fatti} / {prog.totale}</p>
          <button type="button" className="btn-secondario mt-2" onClick={() => ac.current?.abort()}>Annulla</button>
        </div>
      )}
      {msg && <p className="mt-3 text-sm text-slate-800" role="status">{msg}</p>}

      <div className="card mt-6 text-sm text-slate-700">
        <p>Spazio usato: {mb(stima.usage)} su {mb(stima.quota)}</p>
        <p className="mt-1">Archiviazione persistente: {persistente === undefined ? 'non disponibile' : persistente ? 'sì' : 'no (il sistema potrebbe cancellare i dati: fai backup)'}</p>
      </div>

      <h2 className="titolo-sezione mt-8">Apple Watch</h2>
      <p className="mt-2 testo-2">Importa battito e calorie dell’allenamento con un Comando Rapido.</p>
      <div className="mt-3 flex flex-col items-start">
        <Link to="/guida-watch" className="btn-testo underline">Guida al Comando Rapido</Link>
        <button type="button" className="btn-secondario mt-2" onClick={() => {
          const r = parseWatch(ESEMPIO_WATCH)
          if (!r.ok) { setProva([r.errore]); return }
          const d = r.dati
          const n = (v: number | null, u: string) => (v === null ? null : `${v.toLocaleString('it-IT', { maximumFractionDigits: 1 })} ${u}`)
          setProva([`Battito medio: ${n(d.fcMedia, 'bpm') ?? '—'}`, `Massimo: ${n(d.fcMax, 'bpm') ?? '—'} · minimo: ${n(d.fcMin, 'bpm') ?? '—'}`, `Calorie: ${n(d.kcal, 'kcal') ?? '—'}`, `Peso: ${n(d.peso, 'kg') ?? '—'}`])
        }}>Prova importazione</button>
      </div>
      {prova && (
        <div role="status" className="card mt-3 text-sm text-slate-800">
          <p className="font-medium">Esempio (nulla viene salvato)</p>
          {prova.map((r) => <p key={r}>{r}</p>)}
        </div>
      )}

      <div className="mt-4 flex flex-col">
        <Link to="/fonti" className="btn-testo self-start underline">Fonti</Link>
        <Link to="/progressi" className="btn-testo self-start underline">Backup (in Progressi)</Link>
      </div>
      <p className="mt-4 px-1 text-xs text-slate-600">Versione {__APP_VERSION__}</p>
    </section>
  )
}

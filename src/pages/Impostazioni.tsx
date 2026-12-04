import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { pianoAttivo, immaginiDelPiano, scaricaImmagini, tutteLeImmagini } from '../lib/offline'

const btn = 'min-h-[48px] w-full rounded-lg bg-orange-400 px-4 text-base font-semibold text-zinc-950 disabled:opacity-50'

function mb(n?: number) {
  return n === undefined ? '—' : `${(n / 1024 / 1024).toFixed(1)} MB`
}

export default function Impostazioni() {
  const [prog, setProg] = useState<{ fatti: number; totale: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [stima, setStima] = useState<{ usage?: number; quota?: number }>({})
  const [persistente, setPersistente] = useState<boolean | undefined>()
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
    <section className="pb-8">
      <h1 className="text-2xl font-bold text-orange-400">Impostazioni e offline</h1>
      <p className="mt-2 text-sm text-zinc-400">Le immagini si salvano anche quando le apri. Qui puoi scaricarle in anticipo (serve connessione).</p>

      <div className="mt-4 space-y-3">
        <button type="button" className={btn} disabled={occupato} onClick={() => void scaricaScheda()}>Scarica la mia scheda per offline</button>
        <button type="button" className={btn} disabled={occupato} onClick={() => void avvia(tutteLeImmagini())}>Scarica tutto il catalogo (≈1700 immagini)</button>
      </div>

      {prog && (
        <div className="mt-4" role="status">
          <progress className="h-3 w-full" max={prog.totale} value={prog.fatti} aria-label="Avanzamento download" />
          <p className="mt-1 text-sm text-zinc-300">{prog.fatti} / {prog.totale}</p>
          <button type="button" className="mt-2 min-h-[48px] rounded-lg border border-zinc-600 px-4 text-zinc-100" onClick={() => ac.current?.abort()}>Annulla</button>
        </div>
      )}
      {msg && <p className="mt-3 text-sm text-zinc-200" role="status">{msg}</p>}

      <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">
        <p>Spazio usato: {mb(stima.usage)} su {mb(stima.quota)}</p>
        <p className="mt-1">Archiviazione persistente: {persistente === undefined ? 'non disponibile' : persistente ? 'sì' : 'no (il sistema potrebbe cancellare i dati: fai backup)'}</p>
      </div>

      <div className="mt-4 flex flex-col">
        <Link to="/fonti" className="inline-flex min-h-[44px] items-center text-orange-400 underline">Fonti</Link>
        <Link to="/progressi" className="inline-flex min-h-[44px] items-center text-orange-400 underline">Backup (in Progressi)</Link>
      </div>
      <p className="mt-4 text-xs text-zinc-400">Versione {__APP_VERSION__}</p>
    </section>
  )
}

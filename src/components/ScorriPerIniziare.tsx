import { useRef, useState, type PointerEvent } from 'react'
import { IconaFreccia } from './Icone'

const SOGLIA = 0.72

/**
 * Pomello da trascinare verso destra per avviare l'allenamento.
 * È anche un normale pulsante: tocco, Invio o Spazio lo attivano subito (accessibile senza trascinare).
 * Con "riduci movimento" il pomello non scorre con animazione: torna indietro o arriva in fondo di scatto.
 */
export default function ScorriPerIniziare({ etichetta = 'Scorri per iniziare', ariaLabel, onCompleta }: { etichetta?: string; ariaLabel: string; onCompleta: () => void }) {
  const traccia = useRef<HTMLButtonElement>(null)
  const inizio = useRef<{ x: number; max: number; id: number } | null>(null)
  const trascinato = useRef(false)
  const [dx, setDx] = useState(0)
  const [attivo, setAttivo] = useState(false)

  const misura = () => {
    const el = traccia.current
    if (!el) return 0
    const knob = el.querySelector<HTMLElement>('[data-pomello]')
    return Math.max(0, el.clientWidth - (knob?.offsetWidth ?? 52) - 8)
  }

  function giu(e: PointerEvent<HTMLButtonElement>) {
    if (e.button > 0) return // solo tasto principale / dito
    inizio.current = { x: e.clientX, max: misura(), id: e.pointerId }
    trascinato.current = false
    setAttivo(true)
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* jsdom / browser vecchi */ }
  }
  function muovi(e: PointerEvent<HTMLButtonElement>) {
    const s = inizio.current
    if (!s || s.id !== e.pointerId) return
    const d = Math.min(s.max, Math.max(0, e.clientX - s.x))
    if (d > 6) trascinato.current = true
    setDx(d)
  }
  function su(e: PointerEvent<HTMLButtonElement>) {
    const s = inizio.current
    inizio.current = null
    setAttivo(false)
    if (!s || s.id !== e.pointerId) return
    if (trascinato.current && s.max > 0 && dx >= s.max * SOGLIA) {
      setDx(s.max)
      onCompleta()
      return
    }
    setDx(0)
  }

  return (
    <button ref={traccia} type="button" aria-label={ariaLabel}
      onPointerDown={giu} onPointerMove={muovi} onPointerUp={su}
      onPointerCancel={() => { inizio.current = null; setAttivo(false); setDx(0) }}
      onClick={() => {
        // un trascinamento interrotto a metà non deve avviare; un tocco semplice (o Invio/Spazio) sì
        if (trascinato.current) { trascinato.current = false; return }
        onCompleta()
      }}
      className="relative flex h-[60px] flex-1 touch-pan-y select-none items-center overflow-hidden rounded-full bg-white/90 p-1 text-left text-slate-800 shadow-[0_8px_24px_-10px_rgba(0,0,0,0.5)]">
      <span aria-hidden="true" className="absolute inset-y-1 left-1 rounded-full bg-acciaio-200/70"
        style={{ width: dx > 0 ? dx + 52 : 0 }} />
      <span data-pomello="" aria-hidden="true"
        className={`relative z-10 flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-acciaio-500 text-white ${attivo ? '' : 'transition-transform duration-300 ease-out motion-reduce:transition-none'}`}
        style={{ transform: `translateX(${dx}px)` }}>
        <IconaFreccia size={22} />
      </span>
      <span className="relative z-0 flex-1 whitespace-nowrap pl-3 pr-2 text-[14.5px] font-medium transition-opacity" style={{ opacity: dx > 30 ? 0.35 : 1 }}>{etichetta}</span>
    </button>
  )
}

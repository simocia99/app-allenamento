import { useRef, useState, type PointerEvent } from 'react'
import { IconaFreccia } from './Icone'

const SOGLIA = 0.72

/**
 * Pomello da trascinare verso destra per avviare l'allenamento.
 * - Dito/mouse: avvia solo un trascinamento completo; un tocco semplice no (evita avvii per sbaglio).
 * - Tastiera e tecnologie assistive: Invio/Spazio sul pulsante a fuoco avviano (click con detail 0).
 * Il nome accessibile inizia con il testo visibile ("Scorri per iniziare: <dettaglio>").
 * Con "riduci movimento" il pomello non scorre con animazione: torna indietro o arriva in fondo di scatto.
 */
export default function ScorriPerIniziare({ etichetta = 'Scorri per iniziare', dettaglio, onCompleta }: { etichetta?: string; dettaglio?: string; onCompleta: () => void }) {
  const ariaLabel = dettaglio ? `${etichetta}: ${dettaglio}` : etichetta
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
      onClick={(e) => {
        // detail 0 = attivazione da tastiera / screen reader; detail ≥ 1 = tocco o clic del puntatore (ignorato)
        trascinato.current = false
        if (e.detail === 0) onCompleta()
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

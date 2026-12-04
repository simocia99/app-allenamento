import { useEffect, useRef, useState } from 'react'
import { tempoRimanente } from '../lib/sessione'

let ctx: AudioContext | null = null
/** Da chiamare dentro un gesto utente (iOS richiede un gesto per l'audio). */
export function preparaAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { /* audio non disponibile */ }
}

function beep() {
  if (!ctx) return
  try {
    for (let i = 0; i < 2; i++) {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination)
      const t = ctx.currentTime + i * 0.25
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
      o.start(t); o.stop(t + 0.2)
    }
  } catch { /* ignora */ }
}

interface Props { secondi: number; onChiudi: () => void }

export default function TimerRecupero({ secondi, onChiudi }: Props) {
  const fine = useRef(Date.now() + secondi * 1000)
  const [rim, setRim] = useState(secondi)
  const finito = useRef(false)

  useEffect(() => {
    const tick = () => {
      const r = tempoRimanente(fine.current, Date.now())
      setRim(r)
      if (r === 0 && !finito.current) {
        finito.current = true
        navigator.vibrate?.(300)
        beep()
      }
    }
    tick()
    const t = window.setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [])

  const regola = (delta: number) => {
    fine.current += delta * 1000
    const r = tempoRimanente(fine.current, Date.now())
    if (r > 0) finito.current = false
    setRim(r)
  }
  const mm = String(Math.floor(rim / 60)).padStart(1, '0')
  const ss = String(rim % 60).padStart(2, '0')
  const btn = 'btn-secondario min-h-[56px] flex-1 text-lg'

  return (
    // telefono/tablet: foglio a tutta larghezza in basso; ≥1024px: pannello flottante in basso a destra
    <div role="dialog" aria-label="Timer di recupero" className="fixed inset-x-0 bottom-0 z-30 px-3 lg:inset-x-auto lg:right-6 lg:w-[340px] lg:px-0"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="vetro-forte mx-auto max-w-2xl rounded-[32px] bg-white/90 px-4 pb-4 pt-3 text-center shadow-galleggia lg:mb-3 lg:max-w-none lg:pt-4">
        <span aria-hidden="true" className="mx-auto block h-1 w-10 rounded-full bg-slate-300 lg:hidden" />
        <p className="mt-2 text-sm text-slate-600">{rim === 0 ? 'Recupero finito: tocca a te!' : 'Recupero'}</p>
        <p className={`text-[84px] lg:text-[72px] font-extralight leading-none tracking-tight tabular-nums ${rim === 0 ? 'text-emerald-700' : 'text-slate-900'}`} aria-live="off">{mm}:{ss}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" className={btn} onClick={() => regola(-15)}>−15 s</button>
          <button type="button" className={btn} onClick={() => regola(15)}>+15 s</button>
          <button type="button" className="btn-primario min-h-[56px] flex-1 text-lg" onClick={onChiudi}>{rim === 0 ? 'Chiudi' : 'Salta'}</button>
        </div>
      </div>
    </div>
  )
}

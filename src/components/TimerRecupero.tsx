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
  const btn = 'min-h-[56px] flex-1 rounded-xl border border-zinc-600 bg-zinc-800 text-lg font-semibold text-zinc-100'

  return (
    <div role="dialog" aria-label="Timer di recupero" className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-orange-400 bg-zinc-900 px-4 pb-6 pt-4"
      style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm text-zinc-400">{rim === 0 ? 'Recupero finito: tocca a te!' : 'Recupero'}</p>
        <p className={`text-7xl font-bold tabular-nums ${rim === 0 ? 'text-green-400' : 'text-orange-400'}`} aria-live="off">{mm}:{ss}</p>
        <div className="mt-3 flex gap-2">
          <button type="button" className={btn} onClick={() => regola(-15)}>−15 s</button>
          <button type="button" className={btn} onClick={() => regola(15)}>+15 s</button>
          <button type="button" className="min-h-[56px] flex-1 rounded-xl bg-orange-400 text-lg font-bold text-zinc-950" onClick={onChiudi}>{rim === 0 ? 'Chiudi' : 'Salta'}</button>
        </div>
      </div>
    </div>
  )
}

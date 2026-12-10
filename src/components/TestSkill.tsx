import { useEffect, useId, useRef } from 'react'
import { perId } from '../data/esercizi'
import type { Skill, PassoSkill } from '../data/calisthenics'
import { MiniaturaManichino } from './Manichino'

const bersaglio = (p: PassoSkill) => {
  const { tipo, min, max } = p.obiettivo
  const n = min === max ? `${min}` : `${min}–${max}`
  return tipo === 'secondi' ? `${n} secondi` : `${n} ripetizioni`
}

/** Soglia del passo: tenuta di almeno 5 secondi per gli isometrici, una ripetizione pulita per i dinamici. */
const soglia = (p: PassoSkill) => (p.obiettivo.tipo === 'secondi' ? 'Lo tieni almeno 5 secondi' : 'Ne fai almeno 1 ripetizione pulita')

interface Props { skill: Skill; onScegli: (passo: number) => void; onChiudi: () => void; errore?: string }

const FOCALIZZABILI = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Test iniziale: l'utente indica l'ultimo passo della scala che riesce a fare. -1 = nessuno (si parte dalle propedeutiche). */
export default function TestSkill({ skill, onScegli, onChiudi, errore }: Props) {
  const titoloId = useId()
  const domandaId = useId()
  const rif = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prima = document.activeElement as HTMLElement | null
    rif.current?.querySelector<HTMLElement>(FOCALIZZABILI)?.focus()
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onChiudi(); return }
      if (e.key !== 'Tab' || !rif.current) return
      const el = [...rif.current.querySelectorAll<HTMLElement>(FOCALIZZABILI)]
      if (el.length === 0) return
      const primo = el[0], ultimo = el[el.length - 1]
      if (e.shiftKey && (document.activeElement === primo || !rif.current.contains(document.activeElement))) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && (document.activeElement === ultimo || !rif.current.contains(document.activeElement))) { e.preventDefault(); primo.focus() }
    }
    document.addEventListener('keydown', tasto)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', tasto); document.body.style.overflow = overflow; prima?.focus?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const riga = 'vetro flex min-h-[64px] w-full items-center gap-3 rounded-2xl p-2 pr-4 text-left text-slate-900 transition-colors hover:bg-white/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-notte-700'
  return (
    <div className="dialogo-sfondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onChiudi() }}>
      <div ref={rif} role="dialog" aria-modal="true" aria-labelledby={titoloId} aria-describedby={domandaId} className="dialogo flex max-h-[90vh] max-w-lg flex-col">
        <h2 id={titoloId} className="text-xl font-medium text-slate-900">Test iniziale: {skill.nome}</h2>
        <p id={domandaId} className="mt-1 text-slate-800">Qual è l’ultimo passo che riesci a fare?</p>
        {errore && <p role="alert" className="errore mt-2 text-sm">{errore}</p>}
        <ul className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          <li>
            <button type="button" onClick={() => onScegli(-1)} className={riga}>
              <span className="flex min-h-[48px] flex-1 flex-col justify-center pl-3">
                <span className="font-medium">Nessuno ancora</span>
                <span className="text-sm text-slate-600">Parti dalle propedeutiche</span>
              </span>
            </button>
          </li>
          {skill.passi.map((p, i) => {
            const e = perId.get(p.esercizioId)
            return (
              <li key={p.esercizioId}>
                <button type="button" onClick={() => onScegli(i)} className={riga}>
                  {e?.posa
                    ? <MiniaturaManichino posa={e.posa} primari={e.primari} className="h-14 w-[72px]" />
                    : <span aria-hidden="true" className="h-14 w-[72px] shrink-0 rounded-2xl bg-acciaio-200" />}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{i + 1}. {e?.nome ?? p.esercizioId}</span>
                    <span className="block text-sm text-slate-600">Obiettivo: {bersaglio(p)} · {soglia(p)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <button type="button" onClick={onChiudi} className="btn-secondario mt-3 min-h-[48px] w-full">Annulla</button>
      </div>
    </div>
  )
}

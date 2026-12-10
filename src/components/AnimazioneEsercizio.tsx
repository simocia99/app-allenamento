import { useEffect, useState } from 'react'
import { imgUrl } from '../lib/immagini'
import { IconaPausa, IconaPlay } from './Icone'
import Manichino, { LegendaMuscoli, type MuscoliManichino } from './Manichino'
import { POSE } from '../data/pose'

function preferisceMenoMovimento(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

interface Props {
  immagini: string[]
  nome?: string
  /** Figura disegnata (src/data/pose.ts) da usare quando non ci sono foto. */
  posa?: string
  muscoli?: MuscoliManichino
}

/** Alterna i due fotogrammi (posizione iniziale / finale) con dissolvenza ogni 1,2 s. */
export default function AnimazioneEsercizio({ immagini, nome = 'esercizio', posa, muscoli }: Props) {
  if (immagini.length === 0 && posa && POSE[posa]) return <FiguraEsercizio posa={posa} nome={nome} muscoli={muscoli} />
  return <Foto immagini={immagini} nome={nome} />
}

/**
 * Esercizi senza foto (calisthenics): manichino animato. Con prefers-reduced-motion i fotogrammi
 * del movimento (primo e ultimo) stanno affiancati, come per le foto.
 */
function FiguraEsercizio({ posa, nome, muscoli }: { posa: string; nome: string; muscoli?: MuscoliManichino }) {
  const [ridotto] = useState(preferisceMenoMovimento)
  const n = POSE[posa].fotogrammi.length
  const box = 'relative aspect-[3/2] w-full overflow-hidden rounded-[28px] bg-gradient-to-b from-white/95 to-acciaio-200/80 shadow-vetro'
  if (ridotto && n > 1) {
    return (
      <div>
        <div className="grid grid-cols-2 gap-2">
          <div className={box}><Manichino posa={posa} fotogramma={0} titolo={`${nome}: posizione iniziale`} muscoli={muscoli} legenda={false} className="h-full w-full" /></div>
          <div className={box}><Manichino posa={posa} fotogramma={n - 1} titolo={`${nome}: posizione finale`} muscoli={muscoli} legenda={false} className="h-full w-full" /></div>
        </div>
        {muscoli && <LegendaMuscoli className="mt-2 px-1" />}
      </div>
    )
  }
  return (
    <div className={box}>
      <Manichino posa={posa} animato titolo={`${nome}: figura${n > 1 ? ' animata' : ''} con i muscoli che lavorano`} muscoli={muscoli} className="h-full w-full" />
    </div>
  )
}

function Foto({ immagini, nome }: { immagini: string[]; nome: string }) {
  const fotogrammi = immagini.slice(0, 2)
  const [ridotto] = useState(preferisceMenoMovimento)
  const [attivo, setAttivo] = useState(0)
  const [inPlay, setInPlay] = useState(!ridotto)
  const [errore, setErrore] = useState(false)
  const anima = fotogrammi.length === 2 && !ridotto

  useEffect(() => {
    if (!anima || !inPlay) return
    const t = window.setInterval(() => setAttivo((a) => 1 - a), 1200)
    return () => window.clearInterval(t)
  }, [anima, inPlay])

  useEffect(() => { setErrore(false); setAttivo(0) }, [immagini.join('|')])

  const box = 'relative aspect-[3/2] w-full overflow-hidden rounded-[28px] bg-notte-700 shadow-vetro'

  if (fotogrammi.length === 0 || errore) {
    return (
      <div className={`${box} flex items-center justify-center`}>
        <p className="text-white/85">Immagine non disponibile</p>
      </div>
    )
  }

  const alt = (i: number) => `${nome}: ${i === 0 ? 'posizione iniziale' : 'posizione finale'}`

  if (!anima) {
    return (
      <div className={`grid gap-2 ${fotogrammi.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {fotogrammi.map((p, i) => (
          <div key={p} className={box}>
            <img crossOrigin="anonymous" src={imgUrl(p)} alt={alt(i)} loading="lazy" onError={() => setErrore(true)} className="h-full w-full object-cover foto-tonata" />
            <div className="velo-acciaio bg-[#4f6b88]/20" aria-hidden="true" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={box}>
      {fotogrammi.map((p, i) => (
        <img key={p} crossOrigin="anonymous" src={imgUrl(p)} alt={alt(i)} loading="lazy" onError={() => setErrore(true)}
          aria-hidden={attivo !== i}
          className={`absolute inset-0 h-full w-full object-cover foto-tonata transition-opacity duration-500 ${attivo === i ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div className="velo-acciaio bg-[#4f6b88]/20" aria-hidden="true" />
      <button type="button" onClick={() => setInPlay((v) => !v)} aria-pressed={!inPlay}
        aria-label="Pausa animazione"
        className="vetro-forte absolute bottom-3 right-3 flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium text-slate-900">
        {inPlay ? <IconaPausa size={16} /> : <IconaPlay size={16} />}Pausa
      </button>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { imgUrl } from '../lib/immagini'
import { IconaPausa, IconaPlay } from './Icone'

function preferisceMenoMovimento(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

interface Props {
  immagini: string[]
  nome?: string
}

/** Alterna i due fotogrammi (posizione iniziale / finale) con dissolvenza ogni 1,2 s. */
export default function AnimazioneEsercizio({ immagini, nome = 'esercizio' }: Props) {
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
        aria-label={inPlay ? 'Metti in pausa l’animazione' : 'Riproduci l’animazione'}
        className="vetro-forte absolute bottom-3 right-3 flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium text-slate-900">
        {inPlay ? <><IconaPausa size={16} />Pausa</> : <><IconaPlay size={16} />Riproduci</>}
      </button>
    </div>
  )
}

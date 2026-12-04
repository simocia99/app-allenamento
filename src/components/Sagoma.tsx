import { useState } from 'react'
import { imgUrl } from '../lib/immagini'

/**
 * Fotogramma di free-exercise-db usato come "foto" di copertina nelle card scure:
 * scala di grigi (.foto-tonata) + velo acciaio; i gradienti scuri sopra lo fanno leggere come sagoma.
 * Decorativo: aria-hidden, alt vuoto.
 */
export default function Sagoma({ src, className = '', imgClass = '' }: { src?: string; className?: string; imgClass?: string }) {
  const [ko, setKo] = useState(false)
  if (!src || ko) return null
  return (
    <div aria-hidden="true" className={`overflow-hidden ${className}`}>
      <img crossOrigin="anonymous" src={imgUrl(src)} alt="" loading="lazy" onError={() => setKo(true)}
        className={`foto-tonata pointer-events-none h-full w-full select-none object-cover ${imgClass}`} />
      <div className="velo-acciaio" />
    </div>
  )
}

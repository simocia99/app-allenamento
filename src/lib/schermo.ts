import { useEffect, useState } from 'react'

/** Stessa soglia di `lg` in Tailwind: da qui in su barra laterale al posto della barra in basso. */
export const QUERY_DESKTOP = '(min-width: 1024px)'

function corrisponde(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
}

/** true se la media query è soddisfatta; si aggiorna quando la finestra viene ridimensionata. */
export function useMediaQuery(query: string): boolean {
  const [ok, setOk] = useState(() => corrisponde(query))
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(query)
    const cambia = () => setOk(mq.matches)
    cambia()
    mq.addEventListener?.('change', cambia)
    return () => mq.removeEventListener?.('change', cambia)
  }, [query])
  return ok
}

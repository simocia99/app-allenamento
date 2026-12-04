/**
 * Marchio dell'app: una "A" il cui tratto orizzontale è un manubrio.
 * Disegno originale; usato anche in public/icon.svg.
 */
export default function Marchio({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 6 10.5 41M24 6l13.5 35" strokeWidth={5.5} />
        <path d="M9 29h30" strokeWidth={3} />
      </g>
      <g fill="currentColor">
        <rect x="3" y="23" width="5.5" height="12" rx="2" />
        <rect x="39.5" y="23" width="5.5" height="12" rx="2" />
      </g>
    </svg>
  )
}

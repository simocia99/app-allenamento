import type { SVGProps } from 'react'

/** Icone inline (niente font né rete). Tratto 1.8, angoli arrotondati, eredita il colore. */
type P = SVGProps<SVGSVGElement> & { size?: number }

function Base({ size = 22, children, ...r }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...r}>
      {children}
    </svg>
  )
}

export const IconaCasa = (p: P) => <Base {...p}><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5h-6v5.5H5.5A1.5 1.5 0 0 1 4 19z" /></Base>
export const IconaCerca = (p: P) => <Base {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Base>
export const IconaGrafico = (p: P) => <Base {...p}><path d="M5 20V12M10 20V6M15 20v-9M20 20V9" /></Base>
export const IconaManubrio = (p: P) => <Base {...p}><g transform="rotate(-45 12 12)"><path d="M8 12h8M2.5 10v4M21.5 10v4" /><rect x="4.5" y="7" width="3.5" height="10" rx="1.2" /><rect x="16" y="7" width="3.5" height="10" rx="1.2" /></g></Base>
export const IconaPersona = (p: P) => <Base {...p}><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" /></Base>
export const IconaFreccia = (p: P) => <Base {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Base>
export const IconaIndietro = (p: P) => <Base {...p}><path d="M15 5 8 12l7 7" /></Base>
export const IconaAvanti = (p: P) => <Base {...p}><path d="m9 5 7 7-7 7" /></Base>
export const IconaOrologio = (p: P) => <Base {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Base>
export const IconaCalendario = (p: P) => <Base {...p}><rect x="4" y="5.5" width="16" height="15" rx="3" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></Base>
export const IconaLista = (p: P) => <Base {...p}><path d="M5 8h14M5 12h14M5 16h9" /></Base>
export const IconaIngranaggio = (p: P) => <Base {...p}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></Base>
export const IconaPlay = (p: P) => <Base {...p}><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none" /></Base>
export const IconaPausa = (p: P) => <Base {...p}><path d="M8 5.5v13M16 5.5v13" strokeWidth={2.6} /></Base>
export const IconaSpunta = (p: P) => <Base {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Base>
export const IconaChiudi = (p: P) => <Base {...p}><path d="M6 6l12 12M18 6 6 18" /></Base>
export const IconaFoto = (p: P) => <Base {...p}><rect x="3.5" y="6" width="17" height="13" rx="3" /><circle cx="12" cy="12.5" r="3.2" /><path d="M8.5 6 10 3.8h4L15.5 6" /></Base>
export const IconaFuoco = (p: P) => <Base {...p}><path d="M12 21c3.6 0 6-2.4 6-5.8 0-3.7-3-5.5-3.6-9.2-2.2 1.3-3.4 3.4-3.2 5.6-1.2-.6-2-1.8-2.2-3.1C7.3 10.2 6 12.4 6 15.2 6 18.6 8.4 21 12 21z" /></Base>

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { POSE } from '../data/pose'
import { MUSCOLI } from '../data/muscoli'
import {
  R, VIEWBOX, fotogrammaA, inquadra, ingombri, posiziona,
  type Lato, type Posa, type Punto, type Scheletro,
} from '../lib/cinematica'
import { IconaPausa, IconaPlay } from './Icone'

/**
 * Manichino: figura anatomica stilizzata in vista laterale, disegnata dagli angoli articolari della posa
 * (src/data/pose.ts), con l'attrezzo e i muscoli che lavorano evidenziati (principali pieni, secondari tenui).
 * Con `animato` e più fotogrammi interpola gli angoli avanti e indietro; con prefers-reduced-motion resta fermo.
 */

export interface MuscoliManichino { primari: string[]; secondari: string[] }

interface Props {
  posa: string
  muscoli?: MuscoliManichino
  animato?: boolean
  className?: string
  titolo: string
  /** Fotogramma fisso (senza animazione). */
  fotogramma?: number
  /** Legenda dei colori (predefinita se ci sono muscoli). */
  legenda?: boolean
  /** Inquadratura stretta per le miniature (figura più grande, margini minimi). */
  stretta?: boolean
}

// Palette: corpo acciaio chiaro, muscoli principali rossi e secondari ambra (come MappaCorpo, ambra più scura
// e con contorno per avere almeno 3:1 sul colore della figura).
export const COLORE = {
  pelle: '#e9eff6', contorno: '#5f7b98', muscolo: '#d5dfea',
  primario: '#dc2626', primarioBordo: '#991b1b', secondario: '#d97706', secondarioBordo: '#92400e',
  attrezzo: '#334155', attrezzoTenue: '#94a3b8', pavimento: '#94a3b8',
}

/** Rapporto di contrasto WCAG tra due colori #rrggbb. */
export function contrasto(a: string, b: string): number {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Contorno dei muscoli evidenziati (nessuno per quelli a riposo). */
function bordo(fill: string): string | undefined {
  return fill === COLORE.primario ? COLORE.primarioBordo : fill === COLORE.secondario ? COLORE.secondarioBordo : undefined
}

/** Ellisse muscolare con l'eventuale contorno. */
function Ellisse({ m, c, rx, ry, ang, fill, sopra }: { m: string; c: Punto; rx: number; ry: number; ang: number; fill: string; sopra?: boolean }) {
  const b = bordo(fill)
  return (
    <ellipse {...(sopra ? { 'data-sopra': m } : { 'data-muscolo': m })} cx={f1(c.x)} cy={f1(c.y)} rx={rx} ry={ry}
      transform={`rotate(${f1(ang)} ${f1(c.x)} ${f1(c.y)})`} fill={fill}
      stroke={b} strokeWidth={b ? 0.6 : undefined} opacity={sopra ? 0.75 : undefined} />
  )
}

function preferisceMenoMovimento(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// ---------------------------------------------------------------------------
// Tempo dell'animazione: sosta su ogni fotogramma, passaggio con andamento morbido, poi a ritroso.
// ---------------------------------------------------------------------------
const SOSTA = 500
const PASSAGGIO = 1100

/** Posizione t ∈ [0, n−1] dopo `ms` millisecondi (andata e ritorno). */
export function tempoPosa(ms: number, n: number): number {
  if (n < 2) return 0
  const tratto = SOSTA + PASSAGGIO
  const ciclo = 2 * (n - 1) * tratto
  let r = ms % ciclo
  const ritorno = r >= ciclo / 2
  if (ritorno) r -= ciclo / 2
  const i = Math.floor(r / tratto)
  const dentro = r - i * tratto
  const k = dentro < SOSTA ? 0 : (1 - Math.cos(((dentro - SOSTA) / PASSAGGIO) * Math.PI)) / 2
  const t = i + k
  return ritorno ? n - 1 - t : t
}

// ---------------------------------------------------------------------------
// Geometria del disegno
// ---------------------------------------------------------------------------
const f1 = (v: number) => Math.round(v * 10) / 10
const add = (a: Punto, b: Punto, k = 1): Punto => ({ x: a.x + b.x * k, y: a.y + b.y * k })
const unit = (a: Punto, b: Punto): Punto => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d } }

/** Capsula rastremata da a (raggio ra) a b (raggio rb). */
function capsula(a: Punto, b: Punto, ra: number, rb: number): string {
  const u = unit(a, b)
  const n = { x: -u.y, y: u.x }
  const p1 = add(a, n, ra), p2 = add(b, n, rb), p3 = add(b, n, -rb), p4 = add(a, n, -ra)
  return `M${f1(p1.x)},${f1(p1.y)} L${f1(p2.x)},${f1(p2.y)} A${rb},${rb} 0 0 0 ${f1(p3.x)},${f1(p3.y)} L${f1(p4.x)},${f1(p4.y)} A${ra},${ra} 0 0 0 ${f1(p1.x)},${f1(p1.y)} Z`
}

/** Curva chiusa morbida (Catmull-Rom → Bézier) per i punti dati. */
function curvaChiusa(p: Punto[]): string {
  const n = p.length
  let d = `M${f1(p[0].x)},${f1(p[0].y)}`
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n]
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    d += ` C${f1(c1.x)},${f1(c1.y)} ${f1(c2.x)},${f1(c2.y)} ${f1(p2.x)},${f1(p2.y)}`
  }
  return d + ' Z'
}

/** Sagoma del tronco: [distanza dall'anca, mezza larghezza davanti, dietro]. */
const PROFILO_TRONCO: [number, number, number][] = [
  [-7, 5, 6.5], [0, 7, 9.5], [10, 6.5, 7], [20, 7.5, 6.5], [29, 9.5, 7.5], [36, 9, 8], [41.5, 6, 6.5], [45, 3.4, 3.4],
]

function sistema(s: Scheletro) {
  const u = unit(s.bacino, s.collo)
  const fronte = { x: -u.y, y: u.x } // dir(T − 90)
  return { u, fronte }
}

function sagomaTronco(s: Scheletro): string {
  const { u, fronte } = sistema(s)
  const davanti = PROFILO_TRONCO.map(([t, f]) => add(add(s.bacino, u, t), fronte, f))
  const dietro = PROFILO_TRONCO.map(([t, , b]) => add(add(s.bacino, u, t), fronte, -b)).reverse()
  return curvaChiusa([...davanti, ...dietro])
}

type Regione = 'shoulders' | 'chest' | 'lats' | 'middle back' | 'traps' | 'abdominals' | 'lower back' | 'glutes'
  | 'abductors' | 'quadriceps' | 'hamstrings' | 'adductors' | 'calves' | 'biceps' | 'triceps' | 'forearms' | 'neck'

/** Ellisse muscolare in coordinate locali: u lungo il segmento, v di traverso (+ = lato anteriore). */
interface Fascio { m: Regione; u: number; v: number; rx: number; ry: number }

const TRONCO: Fascio[] = [
  { m: 'glutes', u: -1, v: -6.2, rx: 6.5, ry: 4 },
  { m: 'lower back', u: 11, v: -4.6, rx: 7.5, ry: 2.1 },
  { m: 'abdominals', u: 15, v: 4.4, rx: 10.5, ry: 2.5 },
  { m: 'lats', u: 26, v: -2.4, rx: 9, ry: 3.4 },
  { m: 'middle back', u: 34, v: -5.6, rx: 5, ry: 2.1 },
  { m: 'chest', u: 33, v: 5.8, rx: 6.5, ry: 3.2 },
  { m: 'traps', u: 41.5, v: -3.6, rx: 4.2, ry: 2.4 },
  { m: 'abductors', u: -0.5, v: 0.8, rx: 4, ry: 2.6 },
]
const BRACCIO: Fascio[] = [
  { m: 'biceps', u: 14, v: 1.5, rx: 7, ry: 1.9 },
  { m: 'triceps', u: 13, v: -1.6, rx: 8, ry: 2.1 },
  { m: 'shoulders', u: 3, v: 0, rx: 6, ry: 4.6 },
]
const AVAMBRACCIO: Fascio[] = [{ m: 'forearms', u: 7, v: 0.2, rx: 7, ry: 2.3 }]
const COSCIA: Fascio[] = [
  { m: 'quadriceps', u: 18, v: 2.3, rx: 13, ry: 3.1 },
  { m: 'hamstrings', u: 19, v: -2.6, rx: 12, ry: 2.5 },
  { m: 'adductors', u: 9, v: 0, rx: 6.5, ry: 1.5 },
]
const GAMBA: Fascio[] = [{ m: 'calves', u: 10, v: -1.7, rx: 8.5, ry: 2.5 }]

function Fasci({ da, a, fronteSegno, fasci, colore }: { da: Punto; a: Punto; fronteSegno: 1 | -1; fasci: Fascio[]; colore: (m: Regione) => string }) {
  const u = unit(da, a)
  const fr = { x: u.y * fronteSegno, y: -u.x * fronteSegno }
  const ang = (Math.atan2(u.y, u.x) * 180) / Math.PI
  return (
    <>
      {fasci.map((f) => {
        const c = add(add(da, u, f.u), fr, f.v)
        return <Ellisse key={f.m} m={f.m} c={c} rx={f.rx} ry={f.ry} ang={ang} fill={colore(f.m)} />
      })}
    </>
  )
}

function Mano({ l, mani }: { l: Lato; mani: Scheletro['mani'] }) {
  if (mani === 'presa') return <circle cx={f1(l.mano.x)} cy={f1(l.mano.y)} r={R.pugno} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
  return <path d={capsula(l.polso, l.mano, R.mano + 0.3, R.mano - 0.4)} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
}

function Braccio({ l, mani, colore }: { l: Lato; mani: Scheletro['mani']; colore: (m: Regione) => string }) {
  const segno: 1 | -1 = l.gomitoInverso ? -1 : 1
  return (
    <g>
      <path d={capsula(l.gomito, l.polso, R.avambraccio[0], R.avambraccio[1])} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <Fasci da={l.gomito} a={l.polso} fronteSegno={segno} fasci={AVAMBRACCIO} colore={colore} />
      <Mano l={l} mani={mani} />
      <path d={capsula(l.spalla, l.gomito, R.braccio[0], R.braccio[1])} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <Fasci da={l.spalla} a={l.gomito} fronteSegno={segno} fasci={BRACCIO} colore={colore} />
    </g>
  )
}

function Gamba({ l, colore }: { l: Lato; colore: (m: Regione) => string }) {
  return (
    <g>
      <path d={capsula(l.caviglia, l.punta, R.piede[0], R.piede[1])} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <path d={capsula(l.ginocchio, l.caviglia, R.gamba[0], R.gamba[1])} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <Fasci da={l.ginocchio} a={l.caviglia} fronteSegno={1} fasci={GAMBA} colore={colore} />
      <path d={capsula(l.anca, l.ginocchio, R.coscia[0], R.coscia[1])} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <Fasci da={l.anca} a={l.ginocchio} fronteSegno={1} fasci={COSCIA} colore={colore} />
    </g>
  )
}

/** Muscoli del busto evidenziati, ridisegnati sopra il braccio vicino perché non spariscano sotto di esso. */
function MuscoliSopra({ s, colore }: { s: Scheletro; colore: (m: Regione) => string }) {
  const { u, fronte } = sistema(s)
  const ang = (Math.atan2(u.y, u.x) * 180) / Math.PI
  return (
    <g pointerEvents="none">
      {TRONCO.filter((f) => colore(f.m) !== COLORE.muscolo).map((f) => (
        <Ellisse key={f.m} m={f.m} c={add(add(s.bacino, u, f.u), fronte, f.v)} rx={f.rx} ry={f.ry} ang={ang} fill={colore(f.m)} sopra />
      ))}
    </g>
  )
}

function Corpo({ s, colore, frontale }: { s: Scheletro; colore: (m: Regione) => string; frontale?: boolean }) {
  const { u, fronte } = sistema(s)
  const ang = (Math.atan2(u.y, u.x) * 180) / Math.PI
  const ft = { x: Math.sin(((s.aTesta - 90) * Math.PI) / 180), y: Math.cos(((s.aTesta - 90) * Math.PI) / 180) }
  const naso = add(s.testa, ft, R.testa - 0.6)
  const collo0 = add(s.collo, u, -3)
  return (
    <g>
      <path d={capsula(collo0, add(s.testa, unit(s.collo, s.testa), -4), R.collo + 0.4, R.collo)} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <Fasci da={collo0} a={s.testa} fronteSegno={1} fasci={[{ m: 'neck', u: 4.5, v: 0, rx: 3.6, ry: 1.9 }]} colore={colore} />
      {!frontale && <circle data-parte="naso" cx={f1(naso.x)} cy={f1(naso.y)} r={2} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />}
      <circle cx={f1(s.testa.x)} cy={f1(s.testa.y)} r={R.testa} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      <path d={sagomaTronco(s)} fill={COLORE.pelle} stroke={COLORE.contorno} strokeWidth={1} />
      {TRONCO.map((f) => {
        const c = add(add(s.bacino, u, f.u), fronte, f.v)
        return <Ellisse key={f.m} m={f.m} c={c} rx={f.rx} ry={f.ry} ang={ang} fill={colore(f.m)} />
      })}
    </g>
  )
}

/** Attrezzo dietro al corpo (montanti, cinghie, muro, rialzo) e davanti (sbarra, anelli). */
function Attrezzo({ p, s0, muroX, scala, davanti, gradiente }: { p: Posa; s0: Scheletro; muroX?: number; scala: number; davanti: boolean; gradiente: string }) {
  const h = p.altezza ?? 0
  const sw = (v: number) => v / scala
  const out: ReactNode[] = []
  if (!davanti) {
    if (p.pavimento) {
      out.push(<rect key="suolo" x={-2000} y={0} width={4000} height={400} fill={`url(#${gradiente})`} />)
      out.push(<line key="linea" x1={-2000} y1={0} x2={2000} y2={0} stroke={COLORE.pavimento} strokeWidth={sw(1.4)} />)
    }
    if (muroX !== undefined) {
      const x = p.muro === 'sinistra' ? muroX - 2000 : muroX
      out.push(<rect key="muro" x={x} y={-2000} width={2000} height={2000} fill="#dbe3ec" stroke={COLORE.attrezzoTenue} strokeWidth={sw(1.2)} />)
    }
    if (p.attrezzo === 'rialzo') {
      const piedi = (p.rialzoPiede ? [p.rialzoPiede === 'S' ? s0.S : s0.D] : [s0.S, s0.D]).flatMap((l) => [l.caviglia, l.punta])
      const top = Math.max(...piedi.map((q) => q.y)) + R.piede[0]
      const x0 = Math.min(...piedi.map((q) => q.x)) - 10, x1 = Math.max(...piedi.map((q) => q.x)) + 8
      out.push(<rect key="rialzo" x={x0} y={top} width={x1 - x0} height={-top} rx={2} fill="#dbe3ec" stroke={COLORE.attrezzoTenue} strokeWidth={sw(1.2)} />)
    }
    if (p.attrezzo === 'sbarra_bassa') out.push(<line key="montante" x1={0} y1={-h} x2={0} y2={0} stroke={COLORE.attrezzoTenue} strokeWidth={sw(3)} opacity={0.7} />)
    if (p.attrezzo === 'anelli') {
      const y = p.pavimento ? -h : 0
      out.push(<line key="cinghia" x1={0} y1={y - 6} x2={0} y2={-2000} stroke={COLORE.attrezzoTenue} strokeWidth={sw(2.2)} />)
    }
    if (p.attrezzo === 'parallele') {
      out.push(<line key="m1" x1={-42} y1={-h} x2={-42} y2={0} stroke={COLORE.attrezzoTenue} strokeWidth={sw(3)} />)
      out.push(<line key="m2" x1={34} y1={-h} x2={34} y2={0} stroke={COLORE.attrezzoTenue} strokeWidth={sw(3)} />)
    }
    if (p.attrezzo === 'paralleline') {
      out.push(<path key="piedini" d={`M-12,0 L-7,${-h} M12,0 L7,${-h}`} stroke={COLORE.attrezzoTenue} strokeWidth={sw(2.4)} fill="none" strokeLinecap="round" />)
    }
    // presa larga (arciere): la sbarra vista di 3/4, un tratto che si allontana fino alla mano lontana
    const larga = p.fotogrammi.find((f) => f.manoDScartoY !== undefined)
    if (larga && (p.attrezzo === 'sbarra' || p.attrezzo === 'sbarra_bassa')) {
      const y = p.attrezzo === 'sbarra_bassa' ? -h : 0
      const dx = (larga.manoDScarto ?? 0) * 1.3, dy = (larga.manoDScartoY ?? 0) * 1.3
      out.push(<line key="sbarra-3-4" data-parte="sbarra-3-4" x1={-dx * 0.25} y1={y - dy * 0.25} x2={dx} y2={y + dy} stroke={COLORE.attrezzo} strokeWidth={4.2} strokeLinecap="round" />)
    }
    if (p.attrezzo === 'palo') {
      out.push(<rect key="palo" x={(p.paloX ?? 0) - 2.6} y={-2000} width={5.2} height={2000} fill="#64748b" />)
    }
    return <g>{out}</g>
  }
  if (p.attrezzo === 'sbarra' || p.attrezzo === 'sbarra_bassa') {
    const y = p.attrezzo === 'sbarra_bassa' ? -h : 0
    out.push(<circle key="alone" cx={0} cy={y} r={6.5} fill="#94a3b8" opacity={0.25} />)
    out.push(<circle key="sbarra" cx={0} cy={y} r={3.4} fill={COLORE.attrezzo} />)
    out.push(<circle key="riflesso" cx={-1} cy={y - 1} r={1} fill="#94a3b8" />)
  }
  if (p.attrezzo === 'anelli') {
    const y = p.pavimento ? -h : 0
    out.push(<circle key="anello" cx={0} cy={y - 1.5} r={5.6} fill="none" stroke="#475569" strokeWidth={2.2} />)
  }
  if (p.attrezzo === 'parallele') out.push(<rect key="staggio" x={-56} y={-h - 2} width={104} height={4} rx={2} fill={COLORE.attrezzo} />)
  if (p.attrezzo === 'paralleline') out.push(<rect key="impugnatura" x={-14} y={-h - 1.8} width={28} height={3.6} rx={1.8} fill={COLORE.attrezzo} />)
  return <g>{out}</g>
}

export default function Manichino({ posa, muscoli, animato = false, className = '', titolo, fotogramma, legenda, stretta = false }: Props) {
  const p = POSE[posa]
  const n = p?.fotogrammi.length ?? 1
  const [ridotto] = useState(preferisceMenoMovimento)
  const anima = animato && n > 1 && !ridotto && fotogramma === undefined
  const [inPlay, setInPlay] = useState(true)
  const [ms, setMs] = useState(0)

  useEffect(() => {
    if (!anima || !inPlay) return
    const passo = 40
    const id = window.setInterval(() => setMs((v) => v + passo), passo)
    return () => window.clearInterval(id)
  }, [anima, inPlay])

  const gradiente = `manichino-suolo-${useId().replace(/:/g, '')}`
  // fotogramma fermo: le miniature mostrano (e inquadrano) solo il fotogramma rappresentativo
  const fisso = fotogramma ?? (stretta ? p?.rappresentativo ?? 0 : 0)
  const q = useMemo(() => (p ? inquadra(p, stretta ? { margine: 3, massimo: 4, t: Math.min(n - 1, fisso) } : {}) : null), [p, stretta, n, fisso])
  const s0 = useMemo(() => (p ? posiziona(p, p.fotogrammi[0]) : null), [p])

  if (!p || !q || !s0) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <p className="text-sm text-slate-600">Figura non disponibile</p>
      </div>
    )
  }

  const t = anima ? tempoPosa(ms, n) : Math.min(n - 1, fisso)
  const s = posiziona(p, fotogrammaA(p, t))

  const prim = new Set((muscoli?.primari ?? []).flatMap(espandi))
  const sec = new Set((muscoli?.secondari ?? []).flatMap(espandi))
  const colore = (m: Regione) => (prim.has(m) ? COLORE.primario : sec.has(m) ? COLORE.secondario : COLORE.muscolo)
  const mostraLegenda = legenda ?? !!muscoli
  // ombra a terra sotto il corpo
  const ombra = p.pavimento ? ingombri(s).filter((c) => c.p.y + c.r > -6) : []
  const ox0 = ombra.length ? Math.min(...ombra.map((c) => c.p.x - c.r)) : 0
  const ox1 = ombra.length ? Math.max(...ombra.map((c) => c.p.x + c.r)) : 0

  const [lontano, vicino] = p.latoVicino === 'D' ? [s.S, s.D] : [s.D, s.S]
  const grip = p.attrezzo === 'sbarra' || p.attrezzo === 'sbarra_bassa'
  // posizione corrente esposta solo ai test (niente attributi di servizio nel DOM di produzione)
  const datiTest = import.meta.env.MODE === 'test' ? { 'data-t': t.toFixed(2) } : {}

  return (
    <div className={`relative flex flex-col ${className}`}>
      <svg viewBox={`0 0 ${VIEWBOX.w} ${VIEWBOX.h}`} role="img" aria-label={titolo} {...datiTest}
        className="block min-h-0 w-full flex-1" preserveAspectRatio="xMidYMid meet" strokeLinejoin="round">
        <defs>
          <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#cbd5e1" stopOpacity="0.55" />
            <stop offset="0.25" stopColor="#cbd5e1" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform={`translate(${f1(q.dx)} ${f1(q.dy)}) scale(${q.scala.toFixed(3)})`}>
          <Attrezzo p={p} s0={s0} muroX={q.muroX} scala={q.scala} davanti={false} gradiente={gradiente} />
          {ombra.length > 0 && <ellipse cx={(ox0 + ox1) / 2} cy={0.5} rx={(ox1 - ox0) / 2 + 4} ry={2.2} fill="#64748b" opacity={0.18} />}
          <g opacity={0.7} data-lato="lontano">
            <Braccio l={lontano} mani={s.mani} colore={colore} />
            <Gamba l={lontano} colore={colore} />
          </g>
          <Corpo s={s} colore={colore} frontale={p.frontale} />
          <Gamba l={vicino} colore={colore} />
          <Attrezzo p={p} s0={s0} muroX={q.muroX} scala={q.scala} davanti gradiente={gradiente} />
          <Braccio l={vicino} mani={s.mani} colore={colore} />
          <MuscoliSopra s={s} colore={colore} />
          {/* punto di presa disegnato per ultimo, con contorno: la sbarra resta visibile anche davanti al petto */}
          {grip && (
            <circle cx={0} cy={p.attrezzo === 'sbarra_bassa' ? -(p.altezza ?? 0) : 0} r={3} fill={COLORE.attrezzo} stroke="#ffffff" strokeWidth={1.1} />
          )}
        </g>
      </svg>
      {(anima || mostraLegenda) && (
        <div className="flex min-h-[52px] shrink-0 items-center justify-between gap-3 px-3 pb-2">
          {mostraLegenda ? <LegendaMuscoli /> : <span />}
          {anima && (
            <button type="button" onClick={() => setInPlay((v) => !v)} aria-pressed={!inPlay} aria-label="Pausa animazione"
              className="vetro-forte flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium text-slate-900">
              {inPlay ? <IconaPausa size={16} /> : <IconaPlay size={16} />}Pausa
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Legenda dei colori dei muscoli (una sola per figura o per coppia di fotogrammi). */
export function LegendaMuscoli({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 ${className}`} aria-label="Legenda">
      <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border" style={{ background: COLORE.primario, borderColor: COLORE.primarioBordo }} aria-hidden="true" />Muscoli principali</li>
      <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border" style={{ background: COLORE.secondario, borderColor: COLORE.secondarioBordo }} aria-hidden="true" />Muscoli secondari</li>
    </ul>
  )
}

/** Miniatura decorativa (catalogo, scheda, alternative) per gli esercizi senza foto: figura ferma, senza legenda. */
export function MiniaturaManichino({ posa, primari, className = '' }: { posa: string; primari?: string[]; className?: string }) {
  return (
    <span aria-hidden="true" className={`relative isolate block shrink-0 overflow-hidden rounded-2xl bg-gradient-to-b from-white to-acciaio-200 ${className}`}>
      <Manichino posa={posa} titolo="" muscoli={primari ? { primari, secondari: [] } : undefined} legenda={false} stretta className="h-full w-full" />
    </span>
  )
}

/** id muscolo di free-exercise-db → regioni disegnate sul manichino. */
function espandi(id: string): Regione[] {
  if (!MUSCOLI[id]) return []
  return [id as Regione]
}

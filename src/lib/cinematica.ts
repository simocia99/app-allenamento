/**
 * Cinematica diretta del manichino (vista laterale 2D, figura rivolta a destra).
 *
 * Convenzioni degli angoli (gradi):
 * - direzione assoluta di un segmento: 0 = verso il basso, 90 = avanti (destra), 180 = verso l'alto, 270 = indietro;
 * - `tronco`: direzione assoluta bacino → base del collo (180 = in piedi, 90 = prono con la testa a destra,
 *   270 = supino con la testa a sinistra, 0/360 = capovolto);
 * - `collo`: flessione della testa sul tronco (+ = mento al petto);
 * - `spalla`: flessione della spalla (0 = braccio lungo il fianco, 90 = avanti, 180 = sopra la testa,
 *   negativo = estensione, braccio dietro il corpo);
 * - `gomito`: flessione del gomito (0 = teso). Il segno negativo indica la flessione verso il lato opposto,
 *   che in vista laterale compare quando il braccio è ruotato (es. braccia sopra la testa in verticale);
 * - `anca`: flessione dell'anca (0 = gamba in linea col tronco, 90 = coscia avanti, negativo = estensione);
 * - `ginocchio`: flessione del ginocchio (0 = teso);
 * - `piede`: flessione plantare della caviglia (0 = piede a 90° rispetto alla gamba, 60 = punte tese);
 * - S = lato sinistro, vicino a chi guarda (la figura guarda a destra); D = lato destro, lontano, disegnato più chiaro.
 */

export type AttrezzoPosa =
  | 'sbarra' | 'sbarra_bassa' | 'anelli' | 'parallele' | 'paralleline'
  | 'pavimento' | 'muro' | 'palo' | 'rialzo'

export interface Punto { x: number; y: number }

export interface Fotogramma {
  /** Posizione del bacino quando la posa non ha un'ancora (di solito la calcola il posizionamento). */
  bacino?: Punto
  tronco: number
  collo: number
  spallaS: number
  gomitoS: number
  spallaD: number
  gomitoD: number
  ancaS: number
  ginocchioS: number
  ancaD: number
  ginocchioD: number
  piedeS?: number
  piedeD?: number
  /** Scapole: −1 abbassate (spalle lontane dalle orecchie) … +1 elevate. */
  scapole?: number
  /** Come sono le mani: impugnatura (sbarra, anelli, parallele), a terra a palmo aperto, libere. */
  mani?: 'presa' | 'terra' | 'libere'
  /** Divaricata delle gambe sul piano orizzontale (gradi): in vista laterale le gambe appaiono di scorcio. */
  divaricata?: number
  /** Solo l'omero di scorcio (gomiti aperti di lato, es. tripode nella HSPU): fattore 0,3–1. */
  scorcioOmero?: number
  /** Gambe di scorcio verso chi guarda (es. ginocchia al petto nella tuck flag, vista frontale): fattore 0,3–1. */
  scorcioGambe?: number
  /** Arciere: la mano del braccio teso appoggia più avanti (unità lungo x) rispetto a quella vicina. */
  manoDScarto?: number
  /** Come manoDScarto, in verticale (negativo = più in alto): con la sbarra, la presa lontana lungo la sbarra vista di 3/4. */
  manoDScartoY?: number
  /** Gomiti aperti di lato: in vista laterale le braccia appaiono accorciate (fattore 0,5–1). */
  scorcioBraccia?: number
  /** Braccio lontano teso di lato verso il punto d'appoggio della mano vicina (arciere): disegnato di scorcio. */
  braccioDTeso?: boolean
}

export interface Posa {
  attrezzo?: AttrezzoPosa
  /** 1–4 fotogrammi: 1 = tenuta isometrica, 2+ = movimento (andata e ritorno). */
  fotogrammi: Fotogramma[]
  /** Cosa resta fermo nello spazio: mani (presa o appoggio), piede vicino a terra, punto più basso a terra. */
  ancora: 'mani' | 'piede' | 'basso'
  /** Altezza dell'impugnatura dal pavimento (attrezzi con pavimento). */
  altezza?: number
  /** Disegna il pavimento. */
  pavimento: boolean
  /** Muro accanto ai piedi: a sinistra o a destra della figura. */
  muro?: 'sinistra' | 'destra'
  /** Fotogrammi in equilibrio: baricentro sulla verticale dell'appoggio (mani o piede). */
  equilibrio?: number[]
  /** Rialzo (sedia, gradino) solo sotto il piede indicato, es. split squat bulgaro; senza, sotto entrambi. */
  rialzoPiede?: 'S' | 'D'
  /** Ascissa del palo quando l'ancora non è la mano (es. pistol con appoggio). */
  paloX?: number
  /** Posa nel piano frontale (bandiera): niente profilo del viso. */
  frontale?: boolean
  /** Lato disegnato davanti: 'D' quando l'arto che caratterizza l'esercizio è il destro (gamba libera, braccio teso). */
  latoVicino?: 'S' | 'D'
  /** Fotogramma che rappresenta l'esercizio nelle miniature ferme. */
  rappresentativo?: number
}

/** Lunghezze dei segmenti (unità del viewBox, figura alta ~140). */
export const L = {
  tronco: 44, spalla: 37, collo: 7, testa: 8.5,
  braccio: 24, avambraccio: 22, mano: 7, pugno: 3.6,
  coscia: 36, gamba: 34, piede: 11,
}

/** Masse relative dei segmenti (tabelle antropometriche, arrotondate). */
const MASSA = { testa: 0.081, tronco: 0.497, braccio: 0.028, avambraccio: 0.022, coscia: 0.1, gamba: 0.0465, piede: 0.0145 }

export const rad = (g: number) => (g * Math.PI) / 180
export function dir(g: number): Punto { return { x: Math.sin(rad(g)), y: Math.cos(rad(g)) } }
const add = (a: Punto, b: Punto, k = 1): Punto => ({ x: a.x + b.x * k, y: a.y + b.y * k })
const lerp = (a: Punto, b: Punto, t: number): Punto => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
export const dist = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)

export interface Lato {
  spalla: Punto; gomito: Punto; polso: Punto
  /** Fine della mano: centro del pugno (presa), punta delle dita (terra/libere). */
  mano: Punto
  /** Punto di contatto con l'attrezzo/pavimento. */
  presa: Punto
  anca: Punto; ginocchio: Punto; caviglia: Punto; punta: Punto
  /** Angoli assoluti dei segmenti. */
  a: { braccio: number; avambraccio: number; mano: number; coscia: number; gamba: number; piede: number }
  gomitoInverso: boolean
}

export interface Scheletro {
  bacino: Punto
  collo: Punto
  testa: Punto
  aTronco: number
  aTesta: number
  S: Lato
  D: Lato
  mani: 'presa' | 'terra' | 'libere'
}

/** Raggi (mezze larghezze) dei segmenti, per ingombri e disegno. */
export const R = {
  testa: L.testa, collo: 3.2, braccio: [4.3, 3.2], avambraccio: [3.3, 2.3], mano: 2.2, pugno: 3.4,
  coscia: [6.4, 4.4], gamba: [4.4, 2.7], piede: [2.6, 1.6], tronco: 9,
}

function lato(f: Fotogramma, s: 'S' | 'D', bacino: Punto, spalla: Punto, T: number, mani: Scheletro['mani'], bersaglio?: Punto): Lato {
  const sp = s === 'S' ? f.spallaS : f.spallaD
  const go = s === 'S' ? f.gomitoS : f.gomitoD
  const an = s === 'S' ? f.ancaS : f.ancaD
  const gi = s === 'S' ? f.ginocchioS : f.ginocchioD
  const pi = (s === 'S' ? f.piedeS : f.piedeD) ?? 15
  const aBraccio = T + 180 + sp
  const aAvamb = aBraccio + go
  const kb = f.scorcioBraccia ?? 1
  let gomito = add(spalla, dir(aBraccio), L.braccio * kb * (f.scorcioOmero ?? 1))
  let polso = add(gomito, dir(aAvamb), L.avambraccio * kb)
  let aA = aAvamb
  if (s === 'D' && f.braccioDTeso && bersaglio) {
    // braccio teso di lato verso l'appoggio della mano vicina: in vista laterale si vede accorciato
    const d = dist(spalla, bersaglio)
    const k = Math.min(1, (d - (mani === 'presa' ? L.pugno : 0)) / (L.braccio + L.avambraccio))
    const u = { x: (bersaglio.x - spalla.x) / (d || 1), y: (bersaglio.y - spalla.y) / (d || 1) }
    gomito = add(spalla, u, L.braccio * k)
    polso = add(gomito, u, L.avambraccio * k)
    aA = (Math.atan2(u.x, u.y) * 180) / Math.PI
  }
  let mano: Punto, presa: Punto, aMano: number
  if (mani === 'presa') {
    mano = add(polso, dir(aA), L.pugno); presa = mano; aMano = aA
  } else if (mani === 'terra') {
    const avanti = puntaDita(T, bacino, spalla)
    aMano = avanti > 0 ? 90 : 270
    mano = add(polso, dir(aMano), L.mano)
    presa = lerp(polso, mano, 0.35)
  } else {
    aMano = aA; mano = add(polso, dir(aA), L.mano); presa = mano
  }
  const k = Math.cos(rad(f.divaricata ?? 0)) * (f.scorcioGambe ?? 1)
  // divaricata: accenno di 3/4, la gamba lontana sfalsata perché in vista laterale si vedano le gambe aperte
  const aCoscia = T + 180 + an + (s === 'D' && f.divaricata ? 12 : 0)
  const aGamba = aCoscia - gi
  const aPiede = aGamba + 90 - pi
  const ginocchio = add(bacino, dir(aCoscia), L.coscia * k)
  const caviglia = add(ginocchio, dir(aGamba), L.gamba * k)
  const punta = add(caviglia, dir(aPiede), L.piede)
  return {
    spalla, gomito, polso, mano, presa, anca: bacino, ginocchio, caviglia, punta,
    a: { braccio: aBraccio, avambraccio: aA, mano: aMano, coscia: aCoscia, gamba: aGamba, piede: aPiede },
    gomitoInverso: go < 0,
  }
}

/** Verso delle dita con la mano a terra: verso il petto se il petto guarda di lato, altrimenti verso la testa. */
function puntaDita(T: number, bacino: Punto, spalla: Punto): number {
  const fronte = dir(T - 90)
  if (Math.abs(fronte.x) > 0.5) return Math.sign(fronte.x)
  return Math.sign(spalla.x - bacino.x) || 1
}

/** Cinematica diretta con il bacino nell'origine (o in `f.bacino`). */
export function scheletro(f: Fotogramma, mani: Scheletro['mani'] = f.mani ?? 'libere'): Scheletro {
  const bacino = f.bacino ?? { x: 0, y: 0 }
  const T = f.tronco
  const collo = add(bacino, dir(T), L.tronco)
  const spalla = add(bacino, dir(T), L.spalla + 4 * (f.scapole ?? 0))
  const aTesta = T - f.collo
  const testa = add(collo, dir(aTesta), L.collo + L.testa * 0.6)
  const S = lato(f, 'S', bacino, spalla, T, mani)
  const rif = mani === 'terra' ? S.polso : S.presa
  const D = lato(f, 'D', bacino, spalla, T, mani, { x: rif.x + (f.manoDScarto ?? 0), y: rif.y + (f.manoDScartoY ?? 0) })
  return { bacino, collo, testa, aTronco: T, aTesta, S, D, mani }
}

export function trasla(s: Scheletro, d: Punto): Scheletro {
  const m = (p: Punto) => add(p, d)
  const ml = (l: Lato): Lato => ({ ...l, spalla: m(l.spalla), gomito: m(l.gomito), polso: m(l.polso), mano: m(l.mano), presa: m(l.presa), anca: m(l.anca), ginocchio: m(l.ginocchio), caviglia: m(l.caviglia), punta: m(l.punta) })
  return { ...s, bacino: m(s.bacino), collo: m(s.collo), testa: m(s.testa), S: ml(s.S), D: ml(s.D) }
}

/** Baricentro del corpo (somma pesata dei centri dei segmenti). */
export function baricentro(s: Scheletro): Punto {
  const parti: [Punto, number][] = [
    [s.testa, MASSA.testa],
    [lerp(s.bacino, s.collo, 0.5), MASSA.tronco],
  ]
  for (const l of [s.S, s.D]) {
    parti.push([lerp(l.spalla, l.gomito, 0.44), MASSA.braccio])
    parti.push([lerp(l.gomito, l.mano, 0.5), MASSA.avambraccio])
    parti.push([lerp(l.anca, l.ginocchio, 0.43), MASSA.coscia])
    parti.push([lerp(l.ginocchio, l.caviglia, 0.43), MASSA.gamba])
    parti.push([lerp(l.caviglia, l.punta, 0.5), MASSA.piede])
  }
  const tot = parti.reduce((a, [, m]) => a + m, 0)
  return {
    x: parti.reduce((a, [p, m]) => a + p.x * m, 0) / tot,
    y: parti.reduce((a, [p, m]) => a + p.y * m, 0) / tot,
  }
}

/** Cerchi che descrivono l'ingombro del corpo (per bounding box e contatto col pavimento). */
export function ingombri(s: Scheletro, soloGambe = false): { p: Punto; r: number }[] {
  const c: { p: Punto; r: number }[] = []
  const seg = (a: Punto, b: Punto, ra: number, rb: number, n = 4) => {
    for (let i = 0; i <= n; i++) c.push({ p: lerp(a, b, i / n), r: ra + (rb - ra) * (i / n) })
  }
  for (const l of [s.S, s.D]) {
    seg(l.anca, l.ginocchio, R.coscia[0], R.coscia[1])
    seg(l.ginocchio, l.caviglia, R.gamba[0], R.gamba[1])
    seg(l.caviglia, l.punta, R.piede[0], R.piede[1], 2)
  }
  // glutei / bacino
  c.push({ p: s.bacino, r: 8 })
  if (soloGambe) return c
  seg(s.bacino, s.collo, 8.5, 8, 6)
  c.push({ p: s.testa, r: R.testa })
  for (const l of [s.S, s.D]) {
    seg(l.spalla, l.gomito, R.braccio[0], R.braccio[1])
    seg(l.gomito, l.polso, R.avambraccio[0], R.avambraccio[1])
    seg(l.polso, l.mano, R.mano, R.mano, 2)
  }
  return c
}

export function riquadro(cerchi: { p: Punto; r: number }[]) {
  return {
    x0: Math.min(...cerchi.map((c) => c.p.x - c.r)),
    y0: Math.min(...cerchi.map((c) => c.p.y - c.r)),
    x1: Math.max(...cerchi.map((c) => c.p.x + c.r)),
    y1: Math.max(...cerchi.map((c) => c.p.y + c.r)),
  }
}

/** Angoli interpolati tra due fotogrammi (t ∈ [0,1]). */
export function interpola(a: Fotogramma, b: Fotogramma, t: number): Fotogramma {
  const n = (x: number | undefined, y: number | undefined, def: number) => (x ?? def) + ((y ?? def) - (x ?? def)) * t
  return {
    ...(t < 0.5 ? a : b),
    tronco: n(a.tronco, b.tronco, 0), collo: n(a.collo, b.collo, 0),
    spallaS: n(a.spallaS, b.spallaS, 0), gomitoS: n(a.gomitoS, b.gomitoS, 0),
    spallaD: n(a.spallaD, b.spallaD, 0), gomitoD: n(a.gomitoD, b.gomitoD, 0),
    ancaS: n(a.ancaS, b.ancaS, 0), ginocchioS: n(a.ginocchioS, b.ginocchioS, 0),
    ancaD: n(a.ancaD, b.ancaD, 0), ginocchioD: n(a.ginocchioD, b.ginocchioD, 0),
    piedeS: n(a.piedeS, b.piedeS, 15), piedeD: n(a.piedeD, b.piedeD, 15),
    scapole: n(a.scapole, b.scapole, 0), divaricata: n(a.divaricata, b.divaricata, 0),
    scorcioBraccia: n(a.scorcioBraccia, b.scorcioBraccia, 1),
    scorcioGambe: n(a.scorcioGambe, b.scorcioGambe, 1), scorcioOmero: n(a.scorcioOmero, b.scorcioOmero, 1),
    manoDScarto: n(a.manoDScarto, b.manoDScarto, 0), manoDScartoY: n(a.manoDScartoY, b.manoDScartoY, 0),
    bacino: a.bacino && b.bacino ? lerp(a.bacino, b.bacino, t) : a.bacino,
  }
}

/** Posizione (t ∈ [0, n−1]) lungo la sequenza dei fotogrammi. */
export function fotogrammaA(p: Posa, t: number): Fotogramma {
  const n = p.fotogrammi.length
  if (n === 1) return p.fotogrammi[0]
  const tt = Math.max(0, Math.min(n - 1, t))
  const i = Math.min(n - 2, Math.floor(tt))
  return interpola(p.fotogrammi[i], p.fotogrammi[i + 1], tt - i)
}

/** Altezze predefinite dell'impugnatura dal pavimento. */
export const ALTEZZA: Partial<Record<AttrezzoPosa, number>> = { parallele: 104, paralleline: 13, sbarra_bassa: 92, palo: 112 }

/**
 * Posiziona lo scheletro nello spazio "mondo": pavimento a y = 0, presa dell'attrezzo in x = 0.
 * - ancora 'mani': la presa della mano vicina sta nel punto dell'attrezzo (o a terra col palmo);
 * - ancora 'piede': il piede vicino poggia a terra con la caviglia in x = 0 (pianta piatta);
 * - ancora 'basso': il punto più basso tocca terra, bacino in x = 0.
 */
export function posiziona(p: Posa, f: Fotogramma): Scheletro {
  const fp = p.ancora === 'piede' ? piedePiatto(f) : f
  const s = scheletro(fp)
  if (p.ancora === 'mani') {
    const y = s.mani === 'terra' ? -R.avambraccio[1] - 0.6 : p.pavimento ? -(p.altezza ?? ALTEZZA[p.attrezzo!] ?? 0) : 0
    const rif = s.mani === 'terra' ? s.S.polso : s.S.presa
    return trasla(s, { x: -rif.x, y: y - rif.y })
  }
  if (p.ancora === 'piede') {
    const basso = Math.max(s.S.caviglia.y + R.piede[0], s.S.punta.y + R.piede[1])
    return trasla(s, { x: -s.S.caviglia.x, y: -basso })
  }
  const basso = Math.max(...ingombri(s).map((c) => c.p.y + c.r))
  return trasla(s, { x: -s.bacino.x, y: -basso })
}

function piedePiatto(f: Fotogramma): Fotogramma {
  const aGamba = f.tronco + 180 + f.ancaS - f.ginocchioS
  // piede orizzontale in avanti: aGamba + 90 − piede = 90
  return { ...f, piedeS: ((aGamba % 360) + 540) % 360 - 180 }
}

/** Punto più basso del corpo, escluse le braccia (glutei, gambe, piedi). */
export function bassoGambe(s: Scheletro): number {
  return Math.max(...ingombri(s, true).map((c) => c.p.y + c.r))
}

/** Centro dell'appoggio per l'equilibrio: presa (sospensione/impugnatura), metà palmo a terra, metà pianta del piede. */
export function appoggio(p: Posa, s: Scheletro): Punto {
  if (p.ancora === 'piede') return lerp(s.S.caviglia, s.S.punta, 0.4)
  return s.S.presa
}

/** Bisezione su [lo, hi]: zero di una funzione monotona; null se non cambia segno. */
export function bisezione(fn: (x: number) => number, lo: number, hi: number, iter = 50): number | null {
  let flo = fn(lo)
  const fhi = fn(hi)
  if (Number.isNaN(flo) || Number.isNaN(fhi) || flo * fhi > 0) return null
  for (let i = 0; i < iter; i++) {
    const m = (lo + hi) / 2
    const fm = fn(m)
    if (fm * flo <= 0) hi = m
    else { lo = m; flo = fm }
  }
  return (lo + hi) / 2
}

/** Limiti articolari (gradi) usati dai test di plausibilità. */
export const LIMITI = {
  scorcioBraccia: [0.5, 1], scorcioGambe: [0.3, 1], scorcioOmero: [0.3, 1], collo: [-45, 60], spalla: [-180, 190], gomito: [-150, 155], anca: [-45, 160], ginocchio: [0, 160], piede: [-30, 80], scapole: [-1, 1],
} as const

// ---------------------------------------------------------------------------
// Inquadratura: tutti i fotogrammi (e i passaggi intermedi) dentro il viewBox
// ---------------------------------------------------------------------------
export const VIEWBOX = { w: 300, h: 200, margine: 10 }

export interface Inquadratura { scala: number; dx: number; dy: number; muroX?: number }

/** Campioni lungo l'animazione (fotogrammi e punti intermedi). */
export function campioni(p: Posa): number[] {
  const n = p.fotogrammi.length
  const out: number[] = []
  for (let i = 0; i <= (n - 1) * 4; i++) out.push(i / 4)
  return out
}

export function muroX(p: Posa): number | undefined {
  if (!p.muro) return undefined
  const s = posiziona(p, p.fotogrammi[0])
  const piedi = [s.S.punta, s.S.caviglia, s.D.punta, s.D.caviglia]
  return p.muro === 'sinistra'
    ? Math.min(...piedi.map((q) => q.x)) - R.piede[0]
    : Math.max(...piedi.map((q) => q.x)) + R.piede[0] + 1
}

/** Trasformazione mondo → viewBox: scala uniforme (≤ 1) e centratura. */
export function inquadra(p: Posa, opz: { margine?: number; massimo?: number; t?: number } = {}): Inquadratura {
  const cerchi = (opz.t === undefined ? campioni(p) : [opz.t]).flatMap((t) => ingombri(posiziona(p, fotogrammaA(p, t))))
  const b = riquadro(cerchi)
  const mx = muroX(p)
  if (mx !== undefined) { b.x0 = Math.min(b.x0, mx - 6); b.x1 = Math.max(b.x1, mx + 6) }
  if (p.pavimento) b.y1 = Math.max(b.y1, 4)
  if (p.attrezzo === 'anelli') b.y0 = Math.min(b.y0, -10)
  const { w, h } = VIEWBOX
  const margine = opz.margine ?? VIEWBOX.margine
  const scala = Math.min(opz.massimo ?? 1.6, (w - 2 * margine) / (b.x1 - b.x0), (h - 2 * margine) / (b.y1 - b.y0))
  const cx = (b.x0 + b.x1) / 2
  const dx = w / 2 - cx * scala
  // con il pavimento: suolo vicino al bordo inferiore; altrimenti centrato
  const dy = p.pavimento ? h - margine - b.y1 * scala : h / 2 - ((b.y0 + b.y1) / 2) * scala
  return { scala, dx, dy, muroX: mx }
}

/**
 * Pose del manichino per gli esercizi di calisthenics (id = `Esercizio.posa`).
 * Ogni posa segue DESCRIZIONE_POSE in calisthenics.ts. Angoli e convenzioni: src/lib/cinematica.ts.
 *
 * Gli angoli scritti qui sono il punto di partenza; alcuni vincoli fisici vengono poi risolti al caricamento:
 * - 'gambe': il corpo ruota attorno alle spalle (braccia ferme) finché piedi/ginocchia/glutei toccano terra;
 * - 'equilibrio': le braccia ruotano attorno alle spalle finché il baricentro è sulla verticale delle mani;
 * - 'busto': il busto si inclina sull'anca (gambe ferme) finché il baricentro è sopra il piede d'appoggio;
 * - 'paloD': il braccio lontano ruota finché la mano tocca il palo (bandiera);
 * - 'paloSD': entrambe le braccia ruotano finché le mani tornano sul palo del primo fotogramma;
 * - 'muro': il corpo ruota attorno alle spalle finché i piedi restano sul muro del primo fotogramma;
 * - 'maniATerra': (seduti, ancora 'basso') le braccia ruotano finché i palmi toccano terra.
 */
import {
  ALTEZZA, R, appoggio, baricentro, bassoGambe, bisezione, posiziona, scheletro,
  type AttrezzoPosa, type Fotogramma, type Posa,
} from '../lib/cinematica'

export type { Fotogramma, Posa, AttrezzoPosa } from '../lib/cinematica'

type Vincolo = 'gambe' | 'equilibrio' | 'busto' | 'paloD' | 'paloSD' | 'muro' | 'maniATerra'

interface Parziale extends Partial<Fotogramma> {
  spalle?: number; gomiti?: number; anche?: number; ginocchia?: number; piedi?: number
  vincoli?: Vincolo[]
}

interface Grezza {
  attrezzo?: AttrezzoPosa
  ancora?: Posa['ancora']
  pavimento?: boolean
  altezza?: number
  muro?: Posa['muro']
  frontale?: boolean
  latoVicino?: Posa['latoVicino']
  rappresentativo?: number
  rialzoPiede?: Posa['rialzoPiede']
  f: Parziale[]
}

function fg(p: Parziale): Fotogramma & { vincoli: Vincolo[] } {
  const { spalle = 0, gomiti = 0, anche = 0, ginocchia = 0, piedi, vincoli = [], ...r } = p
  return {
    tronco: 180, collo: 0,
    spallaS: spalle, spallaD: spalle, gomitoS: gomiti, gomitoD: gomiti,
    ancaS: anche, ancaD: anche, ginocchioS: ginocchia, ginocchioD: ginocchia,
    piedeS: piedi, piedeD: piedi,
    ...r,
    vincoli,
  }
}

const SENZA_PAVIMENTO: AttrezzoPosa[] = ['sbarra', 'anelli']
const CON_PRESA: AttrezzoPosa[] = ['sbarra', 'sbarra_bassa', 'anelli', 'parallele', 'paralleline', 'palo']

function estremoPiedi(s: ReturnType<typeof posiziona>, lato: 'sinistra' | 'destra'): number {
  const xs = [s.S.punta.x, s.S.caviglia.x, s.D.punta.x, s.D.caviglia.x]
  return lato === 'sinistra' ? Math.min(...xs) : Math.max(...xs)
}

const shiftBraccia = (f: Fotogramma, d: number): Fotogramma => ({ ...f, spallaS: f.spallaS + d, spallaD: f.spallaD + d })

function prepara(g: Grezza): Posa {
  const attrezzo = g.attrezzo ?? 'pavimento'
  const posa: Posa = {
    attrezzo,
    ancora: g.ancora ?? (CON_PRESA.includes(attrezzo) || g.f[0].mani === 'terra' ? 'mani' : 'basso'),
    pavimento: g.pavimento ?? !SENZA_PAVIMENTO.includes(attrezzo),
    altezza: g.altezza ?? ALTEZZA[attrezzo],
    muro: g.muro,
    frontale: g.frontale,
    latoVicino: g.latoVicino,
    rappresentativo: g.rappresentativo,
    rialzoPiede: g.rialzoPiede,
    fotogrammi: [],
    equilibrio: [],
  }
  if (attrezzo === 'muro' && !posa.muro) posa.muro = 'sinistra'
  let paloX: number | null = null
  let piediX: number | null = null
  g.f.forEach((pz, i) => {
    const { vincoli, ...base } = fg({ mani: CON_PRESA.includes(attrezzo) ? 'presa' : undefined, ...pz })
    let f: Fotogramma = base
    for (const v of vincoli) {
      if (v === 'gambe') {
        const ruota = (d: number): Fotogramma => ({ ...f, tronco: f.tronco + d, spallaS: f.spallaS - d, spallaD: f.spallaD - d })
        const d = bisezione((d) => bassoGambe(posiziona(posa, ruota(d))), -70, 70)
        if (d !== null) f = ruota(d)
      } else if (v === 'equilibrio') {
        const err = (d: number) => { const s = posiziona(posa, shiftBraccia(f, d)); return baricentro(s).x - appoggio(posa, s).x }
        const d = bisezione(err, -60, 60)
        if (d !== null) f = shiftBraccia(f, d)
        posa.equilibrio!.push(i)
      } else if (v === 'busto') {
        const inclina = (d: number): Fotogramma => ({ ...f, tronco: f.tronco + d, ancaS: f.ancaS - d, ancaD: f.ancaD - d })
        const err = (d: number) => { const s = posiziona(posa, inclina(d)); return baricentro(s).x - appoggio(posa, s).x }
        const d = bisezione(err, -50, 50)
        if (d !== null) f = inclina(d)
        posa.equilibrio!.push(i)
      } else if (v === 'paloD') {
        const ruota = (d: number): Fotogramma => ({ ...f, spallaD: f.spallaD + d })
        const err = (d: number) => { const s = scheletro(ruota(d)); return s.D.presa.x - s.S.presa.x }
        const d = bisezione(err, -60, 60)
        if (d !== null) f = ruota(d)
      } else if (v === 'muro' && piediX !== null) {
        // i piedi restano appoggiati al muro del primo fotogramma
        // il corpo ruota attorno alle spalle (braccia ferme) finché i piedi tornano sul muro
        const x = piediX
        const ruota = (d: number): Fotogramma => ({ ...f, tronco: f.tronco + d, spallaS: f.spallaS - d, spallaD: f.spallaD - d })
        const d = bisezione((d) => estremoPiedi(posiziona(posa, ruota(d)), posa.muro!) - x, -40, 40)
        if (d !== null) f = ruota(d)
      } else if (v === 'maniATerra') {
        // ancora 'basso' (seduti): le braccia ruotano finché i palmi arrivano al livello dei glutei
        const err = (d: number) => {
          const s = scheletro(shiftBraccia(f, d))
          return s.S.polso.y + R.avambraccio[1] + 0.6 - bassoGambe(s)
        }
        const d = bisezione(err, -60, 60)
        if (d !== null) f = shiftBraccia(f, d)
      } else if (v === 'paloSD' && paloX !== null) {
        const x = paloX
        const d = bisezione((d) => posiziona(posa, shiftBraccia(f, d)).S.presa.x - x, -60, 60)
        if (d !== null) f = shiftBraccia(f, d)
      }
    }
    if (i === 0 && posa.muro) piediX = estremoPiedi(posiziona(posa, f), posa.muro)
    if (i === 0 && attrezzo === 'palo') {
      paloX = posiziona(posa, f).S.presa.x
      if (posa.ancora !== 'mani') posa.paloX = paloX
    }
    posa.fotogrammi.push(f)
  })
  return posa
}

// ---------------------------------------------------------------------------
// Pose grezze
// ---------------------------------------------------------------------------
const PUNTE = 60
const appeso = { spalle: 180, piedi: 40 }
const tuckFL = { tronco: 270, spalle: 60, anche: 140, ginocchia: 150, piedi: PUNTE }
const tuckBL = { tronco: 90, spalle: -70, anche: 148, ginocchia: 150, piedi: PUNTE }
const appoggioSbarra = { tronco: 172, spalle: -12, scapole: -1, anche: 12, piedi: 40 }
const transizioneMU = { tronco: 140, spalle: -75, gomiti: 145, anche: 25, ginocchia: 10, piedi: 40 }

const GREZZE: Record<string, Grezza> = {
  // ---- planche ----
  planche_lean: { f: [{ mani: 'terra', tronco: 100, spalle: 62, piedi: 0, vincoli: ['gambe'] }] },
  tuck_planche: { f: [{ mani: 'terra', tronco: 88, spalle: 85, anche: 140, ginocchia: 150, piedi: PUNTE, collo: 10, vincoli: ['equilibrio'] }] },
  advanced_tuck_planche: { f: [{ mani: 'terra', tronco: 84, spalle: 75, anche: 95, ginocchia: 95, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  straddle_planche: { f: [{ mani: 'terra', tronco: 90, spalle: 65, divaricata: 50, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  full_planche: { f: [{ mani: 'terra', tronco: 90, spalle: 60, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  pseudo_planche_push_up: {
    f: [
      { mani: 'terra', tronco: 100, spalle: 48, piedi: 0, vincoli: ['gambe'] },
      { mani: 'terra', tronco: 95, spalle: -12, gomiti: 80, piedi: 0, vincoli: ['gambe'] },
    ],
  },
  condizionamento_polsi: {
    f: [
      { mani: 'terra', tronco: 95, spalle: 110, anche: 90, ginocchia: 90, piedi: PUNTE, vincoli: ['gambe'] },
      { mani: 'terra', tronco: 95, spalle: 60, anche: 90, ginocchia: 90, piedi: PUNTE, vincoli: ['gambe'] },
    ],
  },
  support_hold: { attrezzo: 'parallele', f: [{ tronco: 180, spalle: -5, scapole: -1, piedi: 40, vincoli: ['equilibrio'] }] },
  pike_push_up: {
    f: [
      { mani: 'terra', tronco: 30, spalle: 170, anche: 100, piedi: 20, vincoli: ['gambe'] },
      { mani: 'terra', tronco: 20, spalle: 90, gomiti: 118, anche: 95, piedi: 20, vincoli: ['gambe'] },
    ],
  },
  hollow_body: { f: [{ tronco: 258, collo: 30, spalle: 160, anche: 30, piedi: PUNTE }] },
  arch_hold: { f: [{ tronco: 106, collo: -10, spalle: 175, anche: -25, piedi: PUNTE }] },
  archer_push_up: {
    latoVicino: 'D',
    f: [
      { mani: 'terra', tronco: 100, spalle: 80, piedi: 0, vincoli: ['gambe'] },
      { mani: 'terra', tronco: 95, spallaS: -5, gomitoS: 95, spallaD: 80, braccioDTeso: true, manoDScarto: 52, piedi: 0, vincoli: ['gambe'] },
    ],
  },
  ring_push_up: {
    attrezzo: 'anelli', pavimento: true, altezza: 16,
    f: [
      { tronco: 100, spalle: 80, piedi: 0, vincoli: ['gambe'] },
      { tronco: 95, spalle: -5, gomiti: 95, piedi: 0, vincoli: ['gambe'] },
    ],
  },
  // ---- sospensioni ----
  dead_hang: { attrezzo: 'sbarra', f: [{ ...appeso, scapole: 1, vincoli: ['equilibrio'] }] },
  active_hang: { attrezzo: 'sbarra', f: [{ ...appeso, tronco: 182, spalle: 178, anche: 5, scapole: -1, piedi: 50, vincoli: ['equilibrio'] }] },
  rematore_anelli: {
    attrezzo: 'anelli', pavimento: true, altezza: 72,
    f: [
      { tronco: 250, spalle: 90, piedi: 20, vincoli: ['gambe'] },
      { tronco: 255, spalle: -40, gomiti: 120, piedi: 20, vincoli: ['gambe'] },
    ],
  },
  archer_pull_up: {
    attrezzo: 'sbarra', latoVicino: 'D', rappresentativo: 1,
    f: [
      { ...appeso, scapole: -1, vincoli: ['equilibrio'] },
      { tronco: 190, spallaS: -25, gomitoS: 140, spallaD: 150, braccioDTeso: true, manoDScarto: -36, manoDScartoY: 6, scapole: -1, anche: 10, piedi: 40, vincoli: ['equilibrio'] },
    ],
  },
  l_hang: { attrezzo: 'sbarra', f: [{ tronco: 190, spalle: 170, anche: 82, piedi: PUNTE, scapole: -1, vincoli: ['equilibrio'] }] },
  tuck_hang_raise: {
    attrezzo: 'sbarra',
    f: [
      { ...appeso, scapole: -1, vincoli: ['equilibrio'] },
      { tronco: 205, spalle: 155, anche: 125, ginocchia: 125, piedi: 40, scapole: -1, vincoli: ['equilibrio'] },
    ],
  },
  // ---- front lever ----
  tuck_front_lever: { attrezzo: 'sbarra', f: [{ ...tuckFL, vincoli: ['equilibrio'] }] },
  advanced_tuck_front_lever: { attrezzo: 'sbarra', f: [{ tronco: 270, spalle: 50, anche: 90, ginocchia: 95, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  one_leg_front_lever: { attrezzo: 'sbarra', f: [{ tronco: 270, spalle: 45, ancaS: 125, ginocchioS: 135, ancaD: 0, ginocchioD: 0, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  straddle_front_lever: { attrezzo: 'sbarra', f: [{ tronco: 270, spalle: 42, divaricata: 50, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  full_front_lever: { attrezzo: 'sbarra', f: [{ tronco: 270, spalle: 38, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  front_lever_raise: {
    attrezzo: 'sbarra',
    f: [
      { tronco: 190, spalle: 170, anche: 135, ginocchia: 140, piedi: PUNTE, vincoli: ['equilibrio'] },
      { ...tuckFL, vincoli: ['equilibrio'] },
    ],
  },
  front_lever_negativo: {
    attrezzo: 'sbarra',
    f: [
      { tronco: 360, spalle: 5, anche: 130, ginocchia: 140, piedi: PUNTE, vincoli: ['equilibrio'] },
      { ...tuckFL, vincoli: ['equilibrio'] },
    ],
  },
  // ---- back lever ----
  skin_the_cat: {
    attrezzo: 'anelli',
    f: [
      { tronco: 190, spalle: 170, anche: 130, ginocchia: 140, piedi: PUNTE, vincoli: ['equilibrio'] },
      { tronco: 500, spalle: -130, anche: 120, ginocchia: 120, piedi: PUNTE, vincoli: ['equilibrio'] },
    ],
  },
  german_hang: { attrezzo: 'anelli', f: [{ tronco: 140, spalle: -135, anche: 25, ginocchia: 10, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  tuck_back_lever: { attrezzo: 'anelli', f: [{ ...tuckBL, vincoli: ['equilibrio'] }] },
  advanced_tuck_back_lever: { attrezzo: 'anelli', f: [{ tronco: 90, spalle: -55, anche: 90, ginocchia: 95, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  straddle_back_lever: { attrezzo: 'anelli', f: [{ tronco: 90, spalle: -45, divaricata: 50, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  full_back_lever: { attrezzo: 'anelli', f: [{ tronco: 90, spalle: -40, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  // ---- verticale ----
  pike_hold: { attrezzo: 'rialzo', f: [{ mani: 'terra', tronco: 5, spalle: 175, anche: 92, piedi: 20 }] },
  verticale_muro: { attrezzo: 'muro', muro: 'sinistra', f: [{ mani: 'terra', tronco: 4, spalle: 178, piedi: PUNTE }] },
  kick_up: {
    f: [
      { mani: 'terra', tronco: 40, spalle: 150, ancaS: -40, ginocchioS: 0, ancaD: 130, ginocchioD: 100, piedeS: PUNTE, piedeD: 0, vincoli: ['gambe'] },
      { mani: 'terra', tronco: 0, spalle: 180, piedi: PUNTE, vincoli: ['equilibrio'] },
    ],
  },
  verticale_libera: { f: [{ mani: 'terra', tronco: 0, spalle: 180, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  hspu_negativo: {
    attrezzo: 'muro', muro: 'destra',
    f: [
      // spalle −180 = braccia sopra la testa come 180, ma l'animazione scende dal lato del muro (gomiti indietro)
      { mani: 'terra', tronco: 358, spalle: -180, piedi: 30 },
      // tripode: omero di scorcio (gomiti aperti di lato e indietro), avambracci verticali, testa davanti alle mani
      { mani: 'terra', tronco: 350, spalle: -90, gomiti: -80, scorcioOmero: 0.7, piedi: 30, vincoli: ['muro'] },
    ],
  },
  // ---- L-sit (alle paralleline) ----
  tuck_sit: { attrezzo: 'paralleline', f: [{ tronco: 176, spalle: 5, scapole: -1, anche: 130, ginocchia: 140, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  one_leg_l_sit: { attrezzo: 'paralleline', f: [{ tronco: 178, spalle: 5, scapole: -1, ancaS: 90, ginocchioS: 0, ancaD: 130, ginocchioD: 135, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  l_sit: { attrezzo: 'paralleline', f: [{ tronco: 178, spalle: 5, scapole: -1, anche: 92, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  l_sit_alto: { attrezzo: 'paralleline', f: [{ tronco: 195, spalle: 5, scapole: -1, anche: 115, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  v_sit: { attrezzo: 'paralleline', f: [{ tronco: 215, spalle: 25, scapole: -1, anche: 140, piedi: PUNTE, vincoli: ['equilibrio'] }] },
  compressione: {
    ancora: 'basso',
    f: [
      { mani: 'terra', tronco: 165, spalle: 40, anche: 105, piedi: 30, vincoli: ['maniATerra'] },
      { mani: 'terra', tronco: 165, spalle: 40, anche: 115, piedi: 30, vincoli: ['maniATerra'] },
    ],
  },
  // ---- muscle-up ----
  trazioni_esplosive: {
    attrezzo: 'sbarra', rappresentativo: 1,
    f: [
      { ...appeso, scapole: -1, vincoli: ['equilibrio'] },
      { tronco: 200, spalle: -40, gomiti: 145, scapole: -1, anche: 15, piedi: 40, vincoli: ['equilibrio'] },
    ],
  },
  transizione_sbarra_bassa: {
    attrezzo: 'sbarra_bassa',
    f: [
      { tronco: 215, spalle: -30, gomiti: 130, piedi: 10, vincoli: ['gambe'] },
      { ...appoggioSbarra, anche: 25, vincoli: ['equilibrio'] },
    ],
  },
  straight_bar_dip: {
    attrezzo: 'sbarra',
    f: [
      { ...appoggioSbarra, anche: 20, ginocchia: 40, vincoli: ['equilibrio'] },
      { tronco: 140, spalle: -65, gomiti: 105, scapole: 0, anche: 40, ginocchia: 60, piedi: 40, vincoli: ['equilibrio'] },
    ],
  },
  muscle_up_negativo: {
    attrezzo: 'sbarra',
    f: [
      { ...appoggioSbarra, vincoli: ['equilibrio'] },
      { ...transizioneMU, vincoli: ['equilibrio'] },
    ],
  },
  muscle_up: {
    attrezzo: 'sbarra', rappresentativo: 2,
    f: [
      { ...appeso, scapole: -1, vincoli: ['equilibrio'] },
      { tronco: 200, spalle: -40, gomiti: 145, scapole: -1, anche: 20, piedi: 40, vincoli: ['equilibrio'] },
      { ...transizioneMU, vincoli: ['equilibrio'] },
      { ...appoggioSbarra, vincoli: ['equilibrio'] },
    ],
  },
  // ---- bandiera (palo verticale) ----
  bandiera_supporto: { attrezzo: 'palo', altezza: 172, frontale: true, f: [{ tronco: 180, spallaS: 150, spallaD: 40, anche: 10, piedi: 40, vincoli: ['paloD'] }] },
  tuck_flag: { attrezzo: 'palo', frontale: true, f: [{ tronco: 92, spallaS: -120, spallaD: 130, anche: 10, ginocchia: 140, scorcioGambe: 0.45, piedi: PUNTE, vincoli: ['paloD'] }] },
  straddle_flag: { attrezzo: 'palo', frontale: true, f: [{ tronco: 90, spallaS: -120, spallaD: 130, ancaS: -30, ancaD: 30, piedi: PUNTE, vincoli: ['paloD'] }] },
  bandiera: { attrezzo: 'palo', frontale: true, f: [{ tronco: 90, spallaS: -120, spallaD: 130, piedi: PUNTE, vincoli: ['paloD'] }] },
  // ---- pistol squat ----
  pistol_assistito: {
    attrezzo: 'palo', ancora: 'piede', latoVicino: 'D', rappresentativo: 1,
    f: [
      { tronco: 180, spalle: 75, gomiti: 10, ancaS: 0, ginocchioS: 0, ancaD: 30, ginocchioD: 0, piedeD: 20 },
      { tronco: 150, spalle: 75, gomiti: 10, ancaS: 140, ginocchioS: 145, ancaD: 120, ginocchioD: 0, piedeD: 20, vincoli: ['paloSD'] },
    ],
  },
  pistol_negativo: {
    ancora: 'piede', latoVicino: 'D', rappresentativo: 1,
    f: [
      { tronco: 180, spalle: 90, ancaS: 0, ginocchioS: 0, ancaD: 35, ginocchioD: 0, piedeD: 20, vincoli: ['busto'] },
      { tronco: 150, spalle: 90, ancaS: 85, ginocchioS: 95, ancaD: 95, ginocchioD: 0, piedeD: 20, vincoli: ['busto'] },
    ],
  },
  pistol: {
    ancora: 'piede', latoVicino: 'D', rappresentativo: 1,
    f: [
      { tronco: 180, spalle: 90, ancaS: 0, ginocchioS: 0, ancaD: 35, ginocchioD: 0, piedeD: 20, vincoli: ['busto'] },
      { tronco: 150, spalle: 90, ancaS: 140, ginocchioS: 150, ancaD: 125, ginocchioD: 0, piedeD: 20, vincoli: ['busto'] },
    ],
  },
  // ---- casa ----
  rematore_tavolo: {
    attrezzo: 'sbarra_bassa', pavimento: true, altezza: 56,
    f: [
      { tronco: 250, spalle: 90, piedi: 20, vincoli: ['gambe'] },
      { tronco: 255, spalle: -40, gomiti: 120, piedi: 20, vincoli: ['gambe'] },
    ],
  },
  rematore_asciugamano: {
    attrezzo: 'palo', ancora: 'piede',
    f: [
      { tronco: 210, spalle: 60, piedi: 0 },
      { tronco: 195, spalle: -20, gomiti: 110, piedi: 0, vincoli: ['paloSD'] },
    ],
  },
  ytw_prono: {
    f: [
      { tronco: 96, collo: -10, spalle: 185, piedi: PUNTE },
      { tronco: 96, collo: -10, spalle: -30, gomiti: 100, scorcioBraccia: 0.7, piedi: PUNTE },
    ],
  },
  bulgaro_sedia: {
    attrezzo: 'rialzo', rialzoPiede: 'D', ancora: 'piede', rappresentativo: 1,
    f: [
      { tronco: 178, spalle: 10, ancaS: 40, ginocchioS: 0, ancaD: -2, ginocchioD: 122, piedeD: 60 },
      { tronco: 165, spalle: 20, ancaS: 90, ginocchioS: 85, ancaD: -20, ginocchioD: 100, piedeD: 60 },
    ],
  },
  shrimp_squat: {
    ancora: 'piede', latoVicino: 'D', rappresentativo: 1,
    f: [
      { tronco: 180, spalle: 90, ancaS: 0, ginocchioS: 0, ancaD: -10, ginocchioD: 100, piedeD: 40, vincoli: ['busto'] },
      { tronco: 140, spalle: 90, ancaS: 100, ginocchioS: 110, ancaD: 10, ginocchioD: 150, piedeD: 40, vincoli: ['busto'] },
    ],
  },
  calf_gradino: {
    f: [
      { tronco: 180, spalle: 10, ancaS: 0, ginocchioS: 0, ancaD: 0, ginocchioD: 90, piedeS: 0, piedeD: 30 },
      { tronco: 180, spalle: 10, ancaS: 0, ginocchioS: 0, ancaD: 0, ginocchioD: 90, piedeS: 45, piedeD: 30 },
    ],
  },
  stacco_una_gamba: {
    ancora: 'piede', rappresentativo: 1,
    f: [
      { tronco: 180, spalle: 0, ancaS: 0, ginocchioS: 10, ancaD: -15, ginocchioD: 30, piedeD: 30, vincoli: ['busto'] },
      { tronco: 96, spalle: 70, ancaS: 100, ginocchioS: 15, ancaD: 0, ginocchioD: 0, piedeD: 30 },
    ],
  },
  leg_curl_asciugamano: {
    f: [
      { tronco: 283, collo: 30, spalle: -10, anche: -16, ginocchia: 20, piedi: 0 },
      { tronco: 286, collo: 30, spalle: -10, anche: 11, ginocchia: 110, piedi: 0 },
    ],
  },
  nordic_curl: {
    f: [
      { tronco: 180, spalle: 10, anche: 0, ginocchia: 90, piedi: 0 },
      { tronco: 125, spalle: 60, anche: 0, ginocchia: 35, piedi: 0 },
    ],
  },
}

export const POSE: Record<string, Posa> = Object.fromEntries(Object.entries(GREZZE).map(([id, g]) => [id, prepara(g)]))

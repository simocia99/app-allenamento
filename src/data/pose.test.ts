import { describe, expect, it } from 'vitest'
import { POSE } from './pose'
import { ESERCIZI_CALI, POSE_RICHIESTE } from './calisthenics'
import {
  L, LIMITI, VIEWBOX, appoggio, baricentro, bassoGambe, campioni, dir, dist, fotogrammaA, ingombri,
  inquadra, posiziona, scheletro, type Fotogramma,
} from '../lib/cinematica'

const neutro: Fotogramma = {
  tronco: 180, collo: 0, spallaS: 0, gomitoS: 0, spallaD: 0, gomitoD: 0, ancaS: 0, ginocchioS: 0, ancaD: 0, ginocchioD: 0,
}

describe('cinematica', () => {
  it('direzioni: 0 giù, 90 avanti, 180 su', () => {
    expect(dir(0).y).toBeCloseTo(1); expect(dir(90).x).toBeCloseTo(1); expect(dir(180).y).toBeCloseTo(-1)
  })

  it('in piedi: testa sopra il bacino, piedi sotto, braccia lungo i fianchi', () => {
    const s = scheletro(neutro)
    expect(s.testa.y).toBeLessThan(s.collo.y)
    expect(s.S.caviglia.y).toBeCloseTo(L.coscia + L.gamba)
    expect(s.S.polso.x).toBeCloseTo(s.S.spalla.x)
    expect(s.S.punta.x).toBeGreaterThan(s.S.caviglia.x) // il piede guarda avanti
  })

  it('le lunghezze dei segmenti restano costanti a ogni angolo', () => {
    const s = scheletro({ ...neutro, tronco: 123, spallaS: 77, gomitoS: 40, ancaS: 100, ginocchioS: 60 })
    expect(dist(s.S.spalla, s.S.gomito)).toBeCloseTo(L.braccio)
    expect(dist(s.S.gomito, s.S.polso)).toBeCloseTo(L.avambraccio)
    expect(dist(s.S.anca, s.S.ginocchio)).toBeCloseTo(L.coscia)
    expect(dist(s.S.ginocchio, s.S.caviglia)).toBeCloseTo(L.gamba)
  })

  it('flessione dell’anca porta la coscia avanti, del ginocchio la gamba indietro', () => {
    const s = scheletro({ ...neutro, ancaS: 90, ginocchioS: 90 })
    expect(s.S.ginocchio.x).toBeGreaterThan(30)
    expect(s.S.caviglia.y).toBeGreaterThan(s.S.ginocchio.y + 30)
  })

  it('baricentro in piedi sulla verticale del bacino', () => {
    const s = scheletro({ ...neutro, piedeS: 0, piedeD: 0 })
    expect(Math.abs(baricentro(s).x)).toBeLessThan(3)
  })
})

describe('pose del manichino', () => {
  it('ogni posa usata da un esercizio esiste in POSE (e nessuna è orfana)', () => {
    for (const e of ESERCIZI_CALI) expect(POSE[e.posa!], e.id).toBeDefined()
    expect(Object.keys(POSE).sort()).toEqual([...POSE_RICHIESTE].sort())
  })

  it.each(Object.entries(POSE))('%s: da 1 a 4 fotogrammi con angoli articolari plausibili', (_id, p) => {
    expect(p.fotogrammi.length).toBeGreaterThanOrEqual(1)
    expect(p.fotogrammi.length).toBeLessThanOrEqual(4)
    const dentro = (v: number | undefined, [a, b]: readonly [number, number], nome: string) => {
      if (v === undefined) return
      expect(v, nome).toBeGreaterThanOrEqual(a)
      expect(v, nome).toBeLessThanOrEqual(b)
    }
    for (const f of p.fotogrammi) {
      dentro(f.collo, LIMITI.collo, 'collo')
      for (const s of [f.spallaS, f.spallaD]) dentro(s, LIMITI.spalla, 'spalla')
      for (const g of [f.gomitoS, f.gomitoD]) dentro(g, LIMITI.gomito, 'gomito')
      for (const a of [f.ancaS, f.ancaD]) dentro(a, LIMITI.anca, 'anca')
      for (const g of [f.ginocchioS, f.ginocchioD]) dentro(g, LIMITI.ginocchio, 'ginocchio')
      dentro(f.piedeS, LIMITI.piede, 'piede')
      dentro(f.piedeD, LIMITI.piede, 'piede')
      dentro(f.scapole, LIMITI.scapole, 'scapole')
      dentro(f.scorcioBraccia, LIMITI.scorcioBraccia, 'scorcioBraccia')
    }
  })

  it.each(Object.entries(POSE))('%s: il corpo resta dentro il viewBox (anche nei passaggi intermedi)', (_id, p) => {
    const q = inquadra(p)
    expect(q.scala).toBeGreaterThanOrEqual(0.7)
    for (const t of campioni(p)) {
      for (const c of ingombri(posiziona(p, fotogrammaA(p, t)))) {
        const x = q.dx + c.p.x * q.scala
        const y = q.dy + c.p.y * q.scala
        const r = c.r * q.scala
        expect(x - r).toBeGreaterThanOrEqual(-0.01)
        expect(x + r).toBeLessThanOrEqual(VIEWBOX.w + 0.01)
        expect(y - r).toBeGreaterThanOrEqual(-0.01)
        expect(y + r).toBeLessThanOrEqual(VIEWBOX.h + 0.01)
      }
    }
  })

  it.each(Object.entries(POSE).filter(([, p]) => p.pavimento))('%s: nessuna parte del corpo sotto il pavimento', (_id, p) => {
    for (const f of p.fotogrammi) {
      const s = posiziona(p, f)
      for (const c of ingombri(s)) expect(c.p.y + c.r).toBeLessThanOrEqual(0.8)
    }
  })

  it.each(Object.entries(POSE).filter(([, p]) => (p.equilibrio ?? []).length > 0))('%s: baricentro sulla verticale dell’appoggio', (_id, p) => {
    for (const i of p.equilibrio!) {
      const s = posiziona(p, p.fotogrammi[i])
      expect(Math.abs(baricentro(s).x - appoggio(p, s).x), `fotogramma ${i}`).toBeLessThan(1)
    }
  })

  it.each(Object.entries(POSE).filter(([, p]) => p.ancora === 'mani'))('%s: le mani stanno sull’attrezzo', (_id, p) => {
    for (const f of p.fotogrammi) {
      const s = posiziona(p, f)
      if (s.mani === 'terra') {
        expect(s.S.polso.y).toBeLessThan(0)
        expect(s.S.polso.y).toBeGreaterThan(-4)
        expect(Math.abs(s.D.polso.y - s.S.polso.y)).toBeLessThan(1.5)
      } else if (p.attrezzo === 'palo') {
        expect(Math.abs(s.D.presa.x - s.S.presa.x)).toBeLessThan(1)
      } else {
        expect(dist(s.D.presa, s.S.presa)).toBeLessThan(1.5)
      }
    }
  })

  it('pose con appoggio dei piedi a terra: i piedi (o ginocchia) toccano il pavimento', () => {
    for (const id of ['planche_lean', 'pseudo_planche_push_up', 'condizionamento_polsi', 'pike_push_up', 'archer_push_up', 'ring_push_up', 'rematore_anelli']) {
      for (const f of POSE[id].fotogrammi) expect(bassoGambe(posiziona(POSE[id], f)), id).toBeCloseTo(0, 0)
    }
  })

  it('pose riconoscibili: leve orizzontali, verticale capovolta, sospensione sotto la sbarra', () => {
    const fl = posiziona(POSE.full_front_lever, POSE.full_front_lever.fotogrammi[0])
    expect(Math.abs(fl.collo.y - fl.bacino.y)).toBeLessThan(6) // corpo orizzontale
    expect(fl.bacino.y).toBeGreaterThan(0) // sotto la sbarra
    const bl = posiziona(POSE.full_back_lever, POSE.full_back_lever.fotogrammi[0])
    expect(Math.abs(bl.collo.y - bl.bacino.y)).toBeLessThan(6)
    const tfl = posiziona(POSE.tuck_front_lever, POSE.tuck_front_lever.fotogrammi[0])
    expect(Math.abs(tfl.collo.y - tfl.bacino.y)).toBeLessThan(8)
    expect(tfl.S.ginocchio.y).toBeLessThan(tfl.bacino.y) // ginocchia al petto (verso l'alto, pancia in su)
    const v = posiziona(POSE.verticale_libera, POSE.verticale_libera.fotogrammi[0])
    expect(v.testa.y).toBeGreaterThan(v.bacino.y)
    expect(v.S.caviglia.y).toBeLessThan(v.bacino.y)
    const pl = posiziona(POSE.full_planche, POSE.full_planche.fotogrammi[0])
    expect(Math.abs(pl.collo.y - pl.bacino.y)).toBeLessThan(6)
    const ls = posiziona(POSE.l_sit, POSE.l_sit.fotogrammi[0])
    expect(Math.abs(ls.S.caviglia.y - ls.bacino.y)).toBeLessThan(8) // gambe orizzontali
    const mu = POSE.muscle_up
    const fine = posiziona(mu, mu.fotogrammi[mu.fotogrammi.length - 1])
    expect(fine.S.spalla.y).toBeLessThan(0) // sopra la sbarra
    const inizio = posiziona(mu, mu.fotogrammi[0])
    expect(inizio.S.spalla.y).toBeGreaterThan(0) // appeso sotto
  })
})

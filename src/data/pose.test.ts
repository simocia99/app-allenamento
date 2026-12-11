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
      dentro(f.scorcioGambe, LIMITI.scorcioGambe, 'scorcioGambe')
      dentro(f.scorcioOmero, LIMITI.scorcioOmero, 'scorcioOmero')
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
        // presa larga dell'arciere: la mano lontana sta sul tratto di sbarra visto di 3/4
        const presaD = { x: s.S.presa.x + (f.manoDScarto ?? 0), y: s.S.presa.y + (f.manoDScartoY ?? 0) }
        expect(dist(s.D.presa, presaD)).toBeLessThan(1.5)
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

  describe('correzioni della revisione biomeccanica', () => {
    const fr = (id: string, i = 0) => posiziona(POSE[id], POSE[id].fotogrammi[i])

    it.each(['tuck_planche', 'advanced_tuck_planche', 'straddle_planche', 'full_planche'])('%s: gambe staccate da terra', (id) => {
      expect(bassoGambe(fr(id))).toBeLessThanOrEqual(-2)
    })

    it('advanced tuck planche: cosce verso il basso, tibie orizzontali all’indietro, piedi non sopra il bacino', () => {
      const s = fr('advanced_tuck_planche')
      expect(Math.abs(s.S.ginocchio.x - s.bacino.x)).toBeLessThan(10)
      expect(Math.abs(s.S.caviglia.y - s.S.ginocchio.y)).toBeLessThan(8)
      expect(s.S.caviglia.x).toBeLessThan(s.S.ginocchio.x)
      expect(s.S.caviglia.y).toBeGreaterThan(s.bacino.y)
    })

    it('hollow body: spalle e piedi sollevati sopra il bacino (barchetta)', () => {
      const s = fr('hollow_body')
      expect(s.collo.y).toBeLessThan(s.bacino.y - 3)
      expect(s.S.caviglia.y).toBeLessThan(s.bacino.y - 5)
    })

    it('compressione: nel secondo fotogramma i talloni si staccano, mani e glutei restano a terra', () => {
      const a = fr('compressione', 0), b = fr('compressione', 1)
      expect(b.S.caviglia.y).toBeLessThan(a.S.caviglia.y - 4)
      for (const s of [a, b]) {
        expect(s.S.polso.y).toBeGreaterThan(-4.5)
        expect(s.S.polso.y).toBeLessThanOrEqual(0)
      }
    })

    it('skin the cat: posizione finale appesa dietro le braccia, piedi verso terra', () => {
      const f = POSE.skin_the_cat.fotogrammi[1]
      const t = ((f.tronco % 360) + 360) % 360
      expect(t).toBeGreaterThanOrEqual(120)
      expect(t).toBeLessThanOrEqual(160)
      const s = fr('skin_the_cat', 1)
      expect(s.S.caviglia.y).toBeGreaterThan(s.S.spalla.y)
    })

    it('HSPU negativa: in basso la testa arriva davanti alle mani, vicino a terra', () => {
      const s = fr('hspu_negativo', 1)
      expect(s.testa.x).toBeLessThanOrEqual(s.S.polso.x - 16)
      // tripode: avambracci quasi verticali, gomito sopra il polso (non appoggiati a terra)
      expect(Math.abs(s.S.gomito.x - s.S.polso.x)).toBeLessThan(9)
      expect(s.S.polso.y - s.S.gomito.y).toBeGreaterThan(15)
      expect(s.testa.y + L.testa).toBeGreaterThan(-4)
    })

    it('tuck flag: cosce di scorcio raccolte verso il petto, non appese verso terra', () => {
      const s = fr('tuck_flag')
      expect(dist(s.bacino, s.S.ginocchio)).toBeLessThan(0.6 * L.coscia)
      expect(Math.abs(s.S.ginocchio.y - s.bacino.y)).toBeLessThan(10)
    })

    it('bandiere: vista frontale (niente profilo del viso)', () => {
      for (const id of ['bandiera_supporto', 'tuck_flag', 'straddle_flag', 'bandiera']) expect(POSE[id].frontale, id).toBe(true)
    })

    it.each(['straddle_planche', 'straddle_front_lever', 'straddle_back_lever'])('%s: gambe visibilmente separate', (id) => {
      const s = fr(id)
      expect(Math.abs(s.D.caviglia.y - s.S.caviglia.y)).toBeGreaterThanOrEqual(6)
    })

    it('arto che caratterizza l’esercizio disegnato dal lato vicino', () => {
      for (const id of ['pistol', 'pistol_negativo', 'pistol_assistito', 'archer_push_up', 'archer_pull_up']) expect(POSE[id].latoVicino, id).toBe('D')
      const ol = POSE.one_leg_front_lever.fotogrammi[0]
      expect(ol.ginocchioS).toBeGreaterThan(90)
      expect(ol.ginocchioD).toBe(0)
      expect(POSE.kick_up.fotogrammi[0].ancaS).toBeLessThan(0)
    })

    it('archer push-up: la mano del braccio teso appoggia a terra, lontana dall’altra', () => {
      const s = fr('archer_push_up', 1)
      expect(Math.abs(s.D.polso.x - s.S.polso.x)).toBeGreaterThanOrEqual(25)
      expect(Math.abs(s.D.polso.y - s.S.polso.y)).toBeLessThan(1.5)
      expect(dist(s.D.spalla, s.D.polso)).toBeGreaterThanOrEqual(0.75 * (L.braccio + L.avambraccio))
    })

    it('archer pull-up: il braccio teso impugna la sbarra lontano dall’altra mano ed è ben visibile', () => {
      const s = fr('archer_pull_up', 1)
      expect(dist(s.D.presa, s.S.presa)).toBeGreaterThanOrEqual(25)
      expect(dist(s.D.spalla, s.D.polso)).toBeGreaterThanOrEqual(0.6 * (L.braccio + L.avambraccio))
      expect(s.testa.y).toBeLessThan(s.S.presa.y)
    })

    it('miniature: inquadrano solo il fotogramma rappresentativo (figura più grande)', () => {
      for (const id of ['muscle_up', 'trazioni_esplosive', 'archer_pull_up']) {
        const p = POSE[id]
        const tutta = inquadra(p, { margine: 3, massimo: 4 })
        const una = inquadra(p, { margine: 3, massimo: 4, t: p.rappresentativo ?? 0 })
        expect(una.scala, id).toBeGreaterThan(tutta.scala * 1.3)
      }
    })
  })
})


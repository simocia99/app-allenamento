import { describe, it, expect } from 'vitest'
import type { Livello, SkillId } from '../types'
import { ESERCIZI, perId } from './esercizi'
import { MUSCOLI } from './muscoli'
import { DESCRIZIONE_POSE, ESERCIZI_CALI, FONTI_CALI, INTEGRAZIONI, POSE_RICHIESTE, RIMAPPA_ATTREZZO, SKILL } from './calisthenics'
import { inSecondi } from '../lib/prescrizione'
import { generaPiano, idoneoPrincipale } from '../lib/generatore'
import type { Profilo } from '../types'

const SKILL_ID: SkillId[] = ['planche', 'front_lever', 'back_lever', 'verticale', 'l_sit', 'muscle_up', 'bandiera', 'pistol_squat']
const RANGO: Record<Livello, number> = { principiante: 0, intermedio: 1, avanzato: 2 }
const nonVuota = (s: unknown) => typeof s === 'string' && s.trim().length > 0
const NUOVI_ATTREZZI = ['sbarra', 'parallele', 'paralleline', 'anelli']

describe('SKILL', () => {
  it('contiene esattamente le 8 skill con id coerente', () => {
    expect(Object.keys(SKILL).sort()).toEqual([...SKILL_ID].sort())
    for (const id of SKILL_ID) expect(SKILL[id].id).toBe(id)
  })

  it.each(SKILL_ID)('%s: testi, zone e almeno 4 passi', (id) => {
    const s = SKILL[id]
    expect(nonVuota(s.nome)).toBe(true)
    expect(nonVuota(s.nomeEn)).toBe(true)
    expect(nonVuota(s.descrizione)).toBe(true)
    expect(s.zone.length).toBeGreaterThan(0)
    expect(s.passi.length).toBeGreaterThanOrEqual(4)
    expect(s.propedeutiche.length).toBeGreaterThanOrEqual(2)
    expect(s.potenziamento.length).toBeGreaterThanOrEqual(2)
    for (const gruppo of s.attrezzi) expect(gruppo.length).toBeGreaterThan(0)
  })

  it('verticale: almeno 6 passi, dal muro alla libera fino ai piegamenti in verticale', () => {
    const ids = SKILL.verticale.passi.map((p) => p.esercizioId)
    expect(ids.length).toBeGreaterThanOrEqual(6)
    const muro = ids.indexOf('cali_verticale_muro')
    const libera = ids.indexOf('cali_verticale_libera')
    const hspu = ids.indexOf('Handstand_Push-Ups')
    expect(muro).toBeGreaterThanOrEqual(0)
    expect(libera).toBeGreaterThan(muro)
    expect(hspu).toBeGreaterThan(libera)
  })

  it('front lever richiede sbarra o anelli; planche, verticale, L-sit e pistol si fanno a terra', () => {
    expect(SKILL.front_lever.attrezzi).toEqual([['sbarra'], ['anelli']])
    for (const id of ['planche', 'verticale', 'l_sit', 'pistol_squat'] as SkillId[]) expect(SKILL[id].attrezzi).toEqual([])
  })

  it('zone a rischio: polso per planche e verticale, gomito per planche/back lever/muscle-up, spalla per back lever e muscle-up', () => {
    expect(SKILL.planche.zone).toEqual(expect.arrayContaining(['polso', 'gomito', 'spalla']))
    expect(SKILL.verticale.zone).toContain('polso')
    expect(SKILL.back_lever.zone).toEqual(expect.arrayContaining(['gomito', 'spalla']))
    expect(SKILL.muscle_up.zone).toEqual(expect.arrayContaining(['gomito', 'spalla']))
    expect(SKILL.pistol_squat.zone).toContain('ginocchio')
    expect(SKILL.bandiera.zone).toContain('schiena_bassa')
    for (const id of ['cali_bandiera_supporto', 'cali_tuck_flag', 'cali_straddle_flag', 'cali_bandiera']) expect(perId.get(id)!.zone).toContain('schiena_bassa')
  })

  it.each(SKILL_ID)('%s: ogni id referenziato esiste nel catalogo unito', (id) => {
    const s = SKILL[id]
    for (const x of [...s.passi.map((p) => p.esercizioId), ...s.propedeutiche, ...s.potenziamento]) expect(perId.has(x), x).toBe(true)
    const passi = s.passi.map((p) => p.esercizioId)
    expect(new Set(passi).size).toBe(passi.length)
  })

  it.each(SKILL_ID)('%s: obiettivi coerenti (secondi ⇔ isometrico) e livelli non decrescenti', (id) => {
    let prec = -1
    for (const p of SKILL[id].passi) {
      const e = perId.get(p.esercizioId)!
      expect(p.obiettivo.min).toBeGreaterThan(0)
      expect(p.obiettivo.max).toBeGreaterThanOrEqual(p.obiettivo.min)
      if (p.obiettivo.tipo === 'secondi') expect(e.isometrico, e.id).toBe(true)
      else expect(e.isometrico ?? false, e.id).toBe(false)
      expect(inSecondi(e.id), e.id).toBe(p.obiettivo.tipo === 'secondi')
      expect(RANGO[e.livello], e.id).toBeGreaterThanOrEqual(prec)
      prec = RANGO[e.livello]
    }
  })

  it('skill dinamiche (muscle-up, pistol) usano ripetizioni nell’ultimo passo', () => {
    expect(SKILL.muscle_up.passi.at(-1)!.obiettivo.tipo).toBe('ripetizioni')
    expect(SKILL.pistol_squat.passi.at(-1)!.obiettivo.tipo).toBe('ripetizioni')
    expect(SKILL.front_lever.passi.at(-1)!.obiettivo.tipo).toBe('secondi')
  })
})

describe('ESERCIZI_CALI', () => {
  it('id unici e nessuna collisione con il catalogo originale', () => {
    const ids = ESERCIZI_CALI.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    const tutti = ESERCIZI.map((e) => e.id)
    expect(new Set(tutti).size).toBe(tutti.length)
  })

  it('il catalogo unito contiene gli esercizi nuovi', () => {
    expect(ESERCIZI.length).toBe(876 + ESERCIZI_CALI.length)
    expect(ESERCIZI_CALI.length).toBeGreaterThanOrEqual(40)
  })

  it.each(ESERCIZI_CALI.map((e) => [e.id, e] as const))('%s completo e valido', (_id, e) => {
    expect(nonVuota(e.nome)).toBe(true)
    expect(nonVuota(e.nomeEn)).toBe(true)
    expect(e.calisthenics).toBe(true)
    expect(nonVuota(e.posa)).toBe(true)
    expect(POSE_RICHIESTE).toContain(e.posa)
    expect(e.istruzioni.length).toBeGreaterThanOrEqual(3)
    expect(e.errori?.length ?? 0).toBeGreaterThanOrEqual(2)
    expect(e.sicurezza?.length ?? 0).toBeGreaterThanOrEqual(1)
    for (const t of [...e.istruzioni, ...(e.errori ?? []), ...(e.sicurezza ?? [])]) expect(nonVuota(t)).toBe(true)
    expect(e.zone.length).toBeGreaterThan(0)
    expect(e.primari.length).toBeGreaterThan(0)
    for (const m of [...e.primari, ...e.secondari]) expect(MUSCOLI[m], `${e.id}: ${m}`).toBeDefined()
    expect(e.immagini).toEqual([])
    for (const a of e.attrezziAlternativi ?? []) expect(a).not.toBe(e.attrezzo)
  })
})

describe('pose', () => {
  it('POSE_RICHIESTE è unica e ogni posa ha una descrizione', () => {
    expect(new Set(POSE_RICHIESTE).size).toBe(POSE_RICHIESTE.length)
    expect(Object.keys(DESCRIZIONE_POSE).sort()).toEqual([...POSE_RICHIESTE].sort())
    for (const p of POSE_RICHIESTE) expect(nonVuota(DESCRIZIONE_POSE[p])).toBe(true)
  })
  it('ogni passo di skill ha una figura (posa) o le foto del catalogo', () => {
    for (const s of Object.values(SKILL)) for (const p of s.passi) {
      const e = perId.get(p.esercizioId)!
      expect(!!e.posa || e.immagini.length > 0, e.id).toBe(true)
    }
  })
})

describe('esercizi esistenti riusati', () => {
  it('RIMAPPA_ATTREZZO punta a id esistenti e il catalogo usa il nuovo attrezzo', () => {
    expect(Object.keys(RIMAPPA_ATTREZZO).length).toBeGreaterThanOrEqual(8)
    for (const [id, a] of Object.entries(RIMAPPA_ATTREZZO)) {
      expect(perId.has(id), id).toBe(true)
      expect(id.startsWith('cali_')).toBe(false)
      expect(NUOVI_ATTREZZI).toContain(a)
      expect(perId.get(id)!.attrezzo).toBe(a)
      expect(perId.get(id)!.calisthenics).toBe(true)
    }
    expect(perId.get('Pullups')!.attrezzo).toBe('sbarra')
    expect(perId.get('Parallel_Bar_Dip')!.attrezzo).toBe('parallele')
    expect(perId.get('Ring_Dips')!.attrezzo).toBe('anelli')
  })
  it('INTEGRAZIONI punta a id esistenti del catalogo originale', () => {
    for (const id of Object.keys(INTEGRAZIONI)) {
      expect(perId.has(id), id).toBe(true)
      expect(id.startsWith('cali_')).toBe(false)
    }
    expect(perId.get('Handstand_Push-Ups')!.zone).toContain('polso')
  })
})

describe('dotazione', () => {
  const BASE: Profilo = {
    sesso: 'M', eta: 30, altezzaCm: 178, pesoKg: 78, obiettivo: 'massa', esperienza: 'avanzato',
    giorni: 4, durataMin: 60, dotazione: ['corpo_libero'], infortuni: [], attivita: 'moderato',
  }
  it('solo corpo libero: nessun esercizio che richiede sbarra (trazioni, sospensioni) o parallele', () => {
    for (const e of ESERCIZI.filter((x) => idoneoPrincipale(x, BASE))) {
      expect(NUOVI_ATTREZZI, e.id).not.toContain(e.attrezzo)
      expect(e.istruzioni.join(' '), e.id).not.toMatch(/sbarra per (le )?trazioni|appenditi a una sbarra/i)
    }
  })
  it('solo palestra: mai anelli o paralleline, sì sbarra e parallele', () => {
    const p = { ...BASE, dotazione: ['palestra'] } as Profilo
    const idonei = ESERCIZI.filter((x) => idoneoPrincipale(x, p))
    for (const e of idonei) expect(['anelli', 'paralleline'], e.id).not.toContain(e.attrezzo)
    expect(idonei.some((e) => e.attrezzo === 'sbarra')).toBe(true)
    expect(idonei.some((e) => e.attrezzo === 'parallele')).toBe(true)
    for (const obiettivo of ['massa', 'forza', 'dimagrimento'] as const) {
      const piano = generaPiano({ ...p, obiettivo }, ESERCIZI)
      for (const s of piano.sedute) for (const pr of s.esercizi) expect(['anelli', 'paralleline'], pr.esercizioId).not.toContain(perId.get(pr.esercizioId)!.attrezzo)
    }
  })
  it('pseudo planche push-up solo nel blocco skill', () => {
    expect(perId.get('cali_pseudo_planche_push_up')!.categoria).toBe('skill')
    expect(SKILL.planche.propedeutiche).toContain('cali_pseudo_planche_push_up')
  })
  it('French press alla sbarra richiede la sbarra', () => {
    expect(RIMAPPA_ATTREZZO.Body_Tricep_Press).toBe('sbarra')
    expect(perId.get('Body_Tricep_Press')!.attrezzo).toBe('sbarra')
  })
  it('le skill e le propedeutiche tecniche non entrano nella scheda generica', () => {
    const p = { ...BASE, dotazione: ['palestra', 'corpo_libero', 'sbarra', 'anelli', 'parallele', 'paralleline'] } as Profilo
    for (const e of ESERCIZI_CALI.filter((x) => x.categoria === 'skill')) expect(idoneoPrincipale(e, p), e.id).toBe(false)
    expect(idoneoPrincipale(perId.get('cali_pike_push_up')!, BASE)).toBe(true)
  })
  it('trazioni dietro la nuca escluse anche con la sbarra', () => {
    expect(idoneoPrincipale(perId.get('Wide-Grip_Rear_Pull-Up')!, { ...BASE, dotazione: ['sbarra'] })).toBe(false)
    expect(idoneoPrincipale(perId.get('Pullups')!, { ...BASE, dotazione: ['sbarra'] })).toBe(true)
  })
})

describe('FONTI_CALI', () => {
  it('fonti con titolo, autore e anno', () => {
    expect(FONTI_CALI.length).toBeGreaterThanOrEqual(5)
    for (const f of FONTI_CALI) {
      expect(nonVuota(f.titolo)).toBe(true)
      expect(nonVuota(f.autore)).toBe(true)
      expect(f.anno).toBeGreaterThan(1990)
      if (f.url) expect(f.url).toMatch(/^https:\/\//)
    }
  })
})

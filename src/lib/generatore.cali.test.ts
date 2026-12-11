import { describe, it, expect } from 'vitest'
import {
  generaPiano, bloccoSkill, valutaAvanzamento, avanzaSkillNelPiano, attrezzoConsentito, storicoPasso, motivoPassoDettaglio,
  type Piano, type Prescrizione,
} from './generatore'
import { prescrizioneSettimana } from './progressione'
import { minutiStimati } from './home'
import { ESERCIZI, perId } from '../data/esercizi'
import { SKILL } from '../data/calisthenics'
import type { Esercizio, Profilo, SkillId } from '../types'

const BASE: Profilo = {
  sesso: 'M', eta: 30, altezzaCm: 178, pesoKg: 78, obiettivo: 'massa', esperienza: 'intermedio',
  giorni: 4, durataMin: 60, dotazione: ['corpo_libero', 'sbarra'], infortuni: [], attivita: 'moderato',
}
const es = (id: string): Esercizio => perId.get(id)!
const tutte = (piano: Piano) => piano.sedute.flatMap((s) => s.esercizi)
const generici = (piano: Piano) => tutte(piano).filter((pr) => !pr.ruolo)
const PUSH_PULL = /^(spinta|tirata)_/
/** Pavimento e "altro" (box, muro) sempre; il resto deve essere nella dotazione (attrezzo o alternativa). */
const eseguibile = (e: Esercizio, p: Profilo) =>
  [e.attrezzo, ...(e.attrezziAlternativi ?? [])].some((a) => a === 'corpo_libero' || a === 'altro' || attrezzoConsentito(a, p))
const conSkill = (p: Partial<Profilo>, skill: SkillId[]): Profilo => ({ ...BASE, ...p, skill })

describe('prevalenza calisthenics', () => {
  for (const giorni of [2, 3, 4, 6] as const) for (const obiettivo of ['massa', 'forza', 'dimagrimento'] as const) {
    it(`corpo libero + sbarra + parallele (${giorni}gg, ${obiettivo}): ≥70% di spinte/tirate principali di calisthenics, attrezzi posseduti`, () => {
      const p: Profilo = { ...BASE, giorni, obiettivo, dotazione: ['corpo_libero', 'sbarra', 'parallele'] }
      const piano = generaPiano(p, ESERCIZI)
      const pp = generici(piano).map((pr) => es(pr.esercizioId)).filter((e) => PUSH_PULL.test(e.pattern))
      expect(pp.length).toBeGreaterThan(0)
      const cali = pp.filter((e) => e.calisthenics).length
      expect(cali / pp.length).toBeGreaterThanOrEqual(0.7)
      for (const pr of tutte(piano)) expect(eseguibile(es(pr.esercizioId), p), pr.esercizioId).toBe(true)
      for (const pr of generici(piano)) expect(es(pr.esercizioId).categoria, pr.esercizioId).not.toBe('skill')
    })
  }

  it('palestra + corpo libero: spinte e tirate di calisthenics, la palestra resta per le gambe', () => {
    for (const giorni of [3, 4, 6] as const) {
      const p: Profilo = { ...BASE, giorni, dotazione: ['palestra', 'corpo_libero'] }
      const piano = generaPiano(p, ESERCIZI)
      const pp = generici(piano).map((pr) => es(pr.esercizioId)).filter((e) => PUSH_PULL.test(e.pattern))
      expect(pp.filter((e) => e.calisthenics).length / pp.length).toBeGreaterThanOrEqual(0.7)
      const gambe = generici(piano).map((pr) => es(pr.esercizioId)).filter((e) => ['quadricipiti', 'femorali', 'glutei'].includes(e.gruppo))
      expect(gambe.length).toBeGreaterThan(0)
      for (const e of gambe) expect(e.attrezzo, e.id).not.toBe('corpo_libero')
      // senza "corpo libero" esplicito la palestra resta quella di sempre
      const soloPalestra = generaPiano({ ...p, dotazione: ['palestra'] }, ESERCIZI)
      const ppP = generici(soloPalestra).map((pr) => es(pr.esercizioId)).filter((e) => PUSH_PULL.test(e.pattern))
      expect(ppP.filter((e) => e.calisthenics).length / ppP.length).toBeLessThan(0.5)
    }
  })

  it('nota trazioni: elastico o negative per chi non è avanzato, su sbarra', () => {
    const prin = generaPiano({ ...BASE, esperienza: 'principiante', dotazione: ['corpo_libero', 'sbarra'] }, ESERCIZI)
    const trazioni = generici(prin).filter((pr) => es(pr.esercizioId).pattern === 'tirata_verticale' && es(pr.esercizioId).attrezzo === 'sbarra')
    expect(trazioni.length).toBeGreaterThan(0)
    for (const pr of trazioni) expect(pr.nota).toMatch(/elastico di assistenza/)
    const avz = generaPiano({ ...BASE, esperienza: 'avanzato', dotazione: ['corpo_libero', 'sbarra'] }, ESERCIZI)
    for (const pr of generici(avz)) expect(pr.nota ?? '').not.toMatch(/elastico di assistenza/)
  })
})

describe('blocco skill', () => {
  it('front lever livello 1: le sedute con tirate iniziano con attivazione + passo, potenziamento nella parte principale, durata rispettata', () => {
    for (const durataMin of [45, 60, 75]) for (const giorni of [3, 4, 6] as const) {
      const p = conSkill({ durataMin, giorni }, ['front_lever'])
      const piano = generaPiano(p, ESERCIZI, undefined, { front_lever: 1 })
      const conBlocco = piano.sedute.filter((s) => s.esercizi.some((pr) => pr.skill === 'front_lever'))
      expect(conBlocco.length).toBeGreaterThanOrEqual(2)
      for (const s of piano.sedute) {
        const tirate = s.focus.includes('dorso')
        if (tirate) expect(conBlocco).toContain(s)
      }
      for (const s of conBlocco) {
        const passo = s.esercizi.find((x) => x.ruolo === 'skill')!
        const prop = s.esercizi.find((x) => x.ruolo === 'propedeutica')
        expect(passo).toMatchObject({ esercizioId: 'cali_advanced_tuck_front_lever', ruolo: 'skill', skill: 'front_lever', ripMin: 10, ripMax: 15 })
        expect(passo.serie).toBeGreaterThanOrEqual(3)
        expect(passo.serie).toBeLessThanOrEqual(4)
        expect(passo.recuperoSec).toBeGreaterThanOrEqual(120)
        expect(passo.recuperoSec).toBeLessThanOrEqual(180)
        expect(passo.nota).toMatch(/qualità prima di tutto: fermati quando la forma cede/i)
        // con sedute corte la propedeutica è l'ultima cosa che si taglia prima del passo (dopo accessori, serie generiche e potenziamento)
        if (durataMin >= 60) expect(prop).toBeDefined()
        if (prop) {
          expect(SKILL.front_lever.propedeutiche).toContain(prop.esercizioId)
          // le propedeutiche del front lever sono attivazione (scapole, corpo cavo): prima del passo, in apertura
          expect(s.esercizi.indexOf(prop)).toBeLessThan(s.esercizi.indexOf(passo))
        }
        expect(s.esercizi.slice(0, s.esercizi.indexOf(passo)).every((x) => x.ruolo === 'propedeutica')).toBe(true)
        const pot = s.esercizi.filter((pr) => pr.ruolo === 'potenziamento')
        expect(pot.length).toBeLessThanOrEqual(1)
        for (const x of pot) expect(SKILL.front_lever.potenziamento).toContain(x.esercizioId)
        const ids = s.esercizi.map((x) => x.esercizioId)
        expect(new Set(ids).size).toBe(ids.length)
        expect(minutiStimati(s), `${s.nome} ${durataMin}min ${giorni}gg`).toBeLessThanOrEqual(durataMin)
        expect(s.esercizi.filter((x) => !x.ruolo).length).toBeGreaterThanOrEqual(2)
      }
      // con 60+ minuti c'è spazio anche per il potenziamento
      if (durataMin >= 60) expect(conBlocco.some((s) => s.esercizi.some((x) => x.ruolo === 'potenziamento'))).toBe(true)
    }
  })

  it('il potenziamento conta come volume del suo gruppo e le gambe non vengono tagliate come accessori', () => {
    for (const giorni of [3, 4] as const) {
      const piano = generaPiano(conSkill({ giorni }, ['front_lever']), ESERCIZI, undefined, { front_lever: 0 })
      const serie = (g: string) => tutte(piano).filter((pr) => pr.ruolo !== 'skill' && pr.ruolo !== 'propedeutica' && es(pr.esercizioId).gruppo === g).reduce((a, pr) => a + pr.serie, 0)
      expect(piano.avvisi.some((a) => /dorso \(/.test(a)), piano.avvisi.join('\n')).toBe(false)
      // al massimo un avviso per causa (tempo del blocco skill, equilibrio spinte/tirate), mai "pochi esercizi"
      expect(piano.avvisi.filter((a) => a.startsWith('Volume')).length).toBeLessThanOrEqual(2)
      expect(piano.avvisi.some((a) => /pochi esercizi disponibili/.test(a)), piano.avvisi.join('\n')).toBe(false)
      for (const g of ['dorso', 'quadricipiti', 'femorali', 'glutei']) expect(serie(g), `${g} ${giorni}gg`).toBeGreaterThanOrEqual(6)
    }
  })

  it('livello -1 (non tiene il primo passo): solo propedeutiche e potenziamento, nessun passo della scala', () => {
    const piano = generaPiano(conSkill({}, ['front_lever']), ESERCIZI, undefined, { front_lever: -1 })
    const sk = tutte(piano).filter((pr) => pr.skill === 'front_lever')
    expect(sk.length).toBeGreaterThan(0)
    expect(sk.some((pr) => pr.ruolo === 'skill')).toBe(false)
    const passi = new Set(SKILL.front_lever.passi.map((x) => x.esercizioId))
    for (const pr of sk) expect(passi.has(pr.esercizioId)).toBe(false)
    for (const s of piano.sedute.filter((x) => x.esercizi.some((pr) => pr.skill))) {
      expect(s.esercizi[0].ruolo).toBe('propedeutica')
      expect(s.esercizi.filter((pr) => pr.ruolo === 'propedeutica').length).toBe(2)
    }
  })

  it('skill testata mai (livello assente) = propedeutiche', () => {
    const piano = generaPiano(conSkill({}, ['front_lever']), ESERCIZI)
    expect(tutte(piano).some((pr) => pr.skill === 'front_lever' && pr.ruolo === 'propedeutica')).toBe(true)
    expect(tutte(piano).some((pr) => pr.ruolo === 'skill')).toBe(false)
  })

  it('settimana 5: il blocco resta con serie dimezzate; nessuna proposta di avanzamento', () => {
    const p = conSkill({}, ['front_lever'])
    const base = bloccoSkill(SKILL.front_lever, 0, p, 1)
    const scarico = bloccoSkill(SKILL.front_lever, 0, p, 5)
    expect(scarico.length).toBe(base.length)
    const iPasso = scarico.findIndex((pr) => pr.ruolo === 'skill')
    expect(scarico[iPasso].esercizioId).toBe('cali_tuck_front_lever')
    scarico.forEach((pr, i) => expect(pr.serie).toBe(Math.max(1, Math.round(base[i].serie / 2))))
    expect(scarico[iPasso].serie).toBeLessThan(base[iPasso].serie)
    expect(scarico[iPasso].nota).toMatch(/scarico/i)
    // in Scheda/Allenamento la settimana si applica alla prescrizione salvata: stesso risultato
    expect(prescrizioneSettimana(base[iPasso], 5).serie).toBe(scarico[iPasso].serie)
    const serie = [15, 15, 15].map((rip) => ({ esercizioId: 'cali_tuck_front_lever', kg: 0, rip, rir: 2 }))
    expect(valutaAvanzamento(SKILL.front_lever, 0, [serie, serie], 3)).toBe('avanza')
    expect(valutaAvanzamento(SKILL.front_lever, 0, [serie, serie], 3, 5)).toBe('resta')
  })

  it('due skill: mai oltre la durata, ciascuna almeno 2 volte; con 6 giorni su sedute diverse', () => {
    for (const giorni of [2, 3, 4, 6] as const) {
      const p = conSkill({ giorni, dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, ['front_lever', 'planche'])
      const piano = generaPiano(p, ESERCIZI, undefined, { front_lever: 0, planche: 1 })
      for (const id of ['front_lever', 'planche'] as const) {
        expect(piano.sedute.filter((s) => s.esercizi.some((pr) => pr.skill === id && pr.ruolo === 'skill')).length, `${id} ${giorni}gg`).toBeGreaterThanOrEqual(2)
      }
      for (const s of piano.sedute) {
        expect(minutiStimati(s), `${s.nome} ${giorni}gg`).toBeLessThanOrEqual(p.durataMin)
        const skillQui = new Set(s.esercizi.filter((pr) => pr.ruolo === 'skill').map((pr) => pr.skill))
        if (skillQui.size === 2) {
          // blocchi brevi: solo il passo, 3 serie
          for (const pr of s.esercizi.filter((x) => x.ruolo === 'skill')) expect(pr.serie).toBe(3)
          expect(s.esercizi.some((x) => x.ruolo === 'propedeutica')).toBe(false)
        }
        if (giorni === 6) expect(skillQui.size).toBeLessThanOrEqual(1)
      }
    }
  })

  it('infortunio che esclude la skill o il passo: skill saltata con avviso, nessuna seduta vuota', () => {
    for (const [skill, zona] of [['front_lever', 'spalla'], ['planche', 'polso'], ['muscle_up', 'gomito'], ['l_sit', 'polso']] as const) {
      const p = conSkill({ infortuni: [zona], dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, [skill])
      let piano: Piano | undefined
      expect(() => { piano = generaPiano(p, ESERCIZI, undefined, { [skill]: 1 }) }).not.toThrow()
      expect(tutte(piano!).some((pr) => pr.skill === skill)).toBe(false)
      expect(piano!.avvisi.some((a) => a.includes(SKILL[skill].nome) && /saltata/.test(a))).toBe(true)
      for (const s of piano!.sedute) expect(s.esercizi.length).toBeGreaterThanOrEqual(3)
      for (const pr of tutte(piano!)) expect(es(pr.esercizioId).zone).not.toContain(zona)
    }
    // il passo corrente carica il collo (piegamenti in verticale), la skill no
    const p = conSkill({ infortuni: ['collo'] }, ['verticale'])
    const piano = generaPiano(p, ESERCIZI, undefined, { verticale: 5 })
    expect(tutte(piano).some((pr) => pr.skill === 'verticale')).toBe(false)
    expect(piano.avvisi.some((a) => a.startsWith('Verticale') && /passo attuale/.test(a))).toBe(true)
  })

  it('solo corpo libero: niente front lever (serve sbarra o anelli), sì verticale, planche, pistol, L-sit a terra', () => {
    const p1 = conSkill({ dotazione: ['corpo_libero'] }, ['front_lever', 'pistol_squat'])
    const piano1 = generaPiano(p1, ESERCIZI, undefined, { front_lever: 2, pistol_squat: 0 })
    expect(tutte(piano1).some((pr) => pr.skill === 'front_lever')).toBe(false)
    expect(piano1.avvisi.some((a) => a.startsWith('Leva frontale') && /sbarra/.test(a))).toBe(true)
    expect(piano1.avvisi.some((a) => /aggiungi l’attrezzatura nel profilo per allenarla/.test(a))).toBe(true)
    expect(piano1.avvisi.some((a) => /aggiungili/.test(a))).toBe(false)
    // pistol squat: il primo passo è il box squat (attrezzo "altro"), ammesso per le skill
    expect(tutte(piano1).some((pr) => pr.esercizioId === 'Single-Leg_High_Box_Squat' && pr.ruolo === 'skill')).toBe(true)
    const p2 = conSkill({ dotazione: ['corpo_libero'] }, ['verticale', 'planche'])
    const piano2 = generaPiano(p2, ESERCIZI, undefined, { verticale: 1, planche: 0 })
    const p3 = conSkill({ dotazione: ['corpo_libero'] }, ['l_sit'])
    const piano3 = generaPiano(p3, ESERCIZI, undefined, { l_sit: 2 })
    expect(tutte(piano2).some((pr) => pr.esercizioId === 'cali_verticale_muro')).toBe(true)
    expect(tutte(piano2).some((pr) => pr.esercizioId === 'cali_planche_lean')).toBe(true)
    expect(tutte(piano3).some((pr) => pr.esercizioId === 'cali_l_sit')).toBe(true)
    for (const [p, piano] of [[p1, piano1], [p2, piano2], [p3, piano3]] as const) {
      for (const pr of tutte(piano)) expect(eseguibile(es(pr.esercizioId), p), pr.esercizioId).toBe(true)
      expect(piano.avvisi.every((a) => !/undefined/.test(a))).toBe(true)
    }
  })

  it('un principiante può lavorare sui passi avanzati della skill scelta (niente filtro esperienza sui passi)', () => {
    const piano = generaPiano(conSkill({ esperienza: 'principiante' }, ['front_lever']), ESERCIZI, undefined, { front_lever: 4 })
    expect(tutte(piano).some((pr) => pr.esercizioId === 'cali_full_front_lever' && pr.ruolo === 'skill')).toBe(true)
  })

  it('spiegazioni: una riga per skill', () => {
    const piano = generaPiano(conSkill({}, ['front_lever', 'l_sit']), ESERCIZI, undefined, { front_lever: 0, l_sit: -1 })
    const testi = piano.spiegazioni.map((x) => x.testo)
    expect(testi.some((t) => t.startsWith('Leva frontale (front lever): lavori su Leva frontale raccolta (tuck front lever), obiettivo 15 s in ogni serie'))).toBe(true)
    expect(testi.some((t) => t.startsWith('L-sit fino al V-sit (l-sit to v-sit): lavori sulle propedeutiche'))).toBe(true)
    expect(testi.some((t) => /due sedute di fila/.test(t))).toBe(true)
  })

  it('profili e livelli vecchi: senza skill, senza livelli, id sconosciuti → nessun blocco, nessun errore', () => {
    const vecchio = { ...BASE } as Profilo
    delete (vecchio as Partial<Profilo>).skill
    const a = generaPiano(vecchio, ESERCIZI)
    expect(tutte(a).some((pr) => pr.ruolo)).toBe(false)
    const b = generaPiano({ ...BASE, skill: ['zzz' as SkillId] }, ESERCIZI, undefined, { zzz: 3 } as never)
    expect(tutte(b).some((pr) => pr.ruolo)).toBe(false)
    const c = generaPiano({ ...BASE, skill: ['front_lever'] }, ESERCIZI, undefined, { front_lever: 99 })
    expect(tutte(c).some((pr) => pr.esercizioId === 'cali_full_front_lever')).toBe(true)
    // stesso piano senza skill = come prima (nessun effetto collaterale)
    expect(generaPiano(vecchio, ESERCIZI, 7).sedute).toEqual(generaPiano({ ...vecchio, skill: [] }, ESERCIZI, 7).sedute)
  })
})

describe('valutaAvanzamento (2 sedute di fila, tutte le serie prescritte)', () => {
  const s = (esercizioId: string, ...rips: number[]) => rips.map((rip) => ({ esercizioId, kg: 0, rip, rir: 2 }))
  const FL = 'cali_tuck_front_lever'
  it('avanza solo se in 2 sedute consecutive ogni serie prescritta arriva al massimo', () => {
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 16), s(FL, 15, 15, 15)], 3)).toBe('avanza')
    // una sola seduta all'obiettivo non basta
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 15)], 3)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 14, 15), s(FL, 15, 15, 15)], 3)).toBe('resta')
    // serie prescritte 4: tre serie al massimo non bastano
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 15, 10), s(FL, 15, 15, 15, 15)], 4)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 15, 15), s(FL, 15, 15, 15, 15)], 4)).toBe('avanza')
    // contano le ultime 2 sedute con il passo; altri esercizi ignorati
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 15), [...s(FL, 15, 15, 15), ...s('Pullups', 3)], s('Pullups', 8)], 3)).toBe('avanza')
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 15), s(FL, 12, 15, 15), s(FL, 15, 15, 15)], 3)).toBe('resta')
  })
  it('dinamico (pistol): ripetizioni al massimo in ogni serie, per due sedute', () => {
    const B = 'Single-Leg_High_Box_Squat'
    expect(valutaAvanzamento(SKILL.pistol_squat, 0, [s(B, 8, 8, 8), s(B, 8, 8, 8)], 3)).toBe('avanza')
    expect(valutaAvanzamento(SKILL.pistol_squat, 0, [s(B, 8, 8, 8), s(B, 8, 7, 8)], 3)).toBe('resta')
  })
  it('regredisci: 2 sedute di fila con la serie migliore sotto il minimo (mai dal primo passo)', () => {
    const AT = 'cali_advanced_tuck_front_lever'
    expect(valutaAvanzamento(SKILL.front_lever, 1, [s(AT, 6, 5, 4), s(AT, 8, 7)], 3)).toBe('regredisci')
    expect(valutaAvanzamento(SKILL.front_lever, 1, [s(AT, 6, 5, 4), s(AT, 10, 7, 6)], 3)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, 1, [s(AT, 6, 5, 4)], 3)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 5, 5), s(FL, 4, 4)], 3)).toBe('resta')
  })
  it('ultimo passo, propedeutiche o settimana 5: nessuna proposta di avanzamento', () => {
    expect(valutaAvanzamento(SKILL.front_lever, 4, [s('cali_full_front_lever', 10, 10, 10), s('cali_full_front_lever', 10, 10, 10)], 3)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, -1, [s('cali_hollow_body', 60, 60, 60), s('cali_hollow_body', 60, 60, 60)], 3)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, 0, [s(FL, 15, 15, 15), s(FL, 15, 15, 15)], 3, 5)).toBe('resta')
    expect(valutaAvanzamento(SKILL.front_lever, 1, [s('cali_advanced_tuck_front_lever', 2), s('cali_advanced_tuck_front_lever', 2)], 3, 5)).toBe('resta')
  })
})

describe('avanzaSkillNelPiano', () => {
  it('sostituisce solo il passo della skill nelle sedute del piano, conserva serie, id e resto', () => {
    const p = conSkill({ giorni: 3 }, ['front_lever'])
    const piano = generaPiano(p, ESERCIZI, 3, { front_lever: 0 })
    const nuovo = avanzaSkillNelPiano(piano, 'front_lever', 1)
    expect(nuovo.id).toBe(piano.id)
    piano.sedute.forEach((s, i) => {
      const prima = s.esercizi.find((pr) => pr.ruolo === 'skill')
      const dopo = nuovo.sedute[i].esercizi.find((pr) => pr.ruolo === 'skill')
      if (!prima) { expect(nuovo.sedute[i]).toEqual(s); return }
      expect(dopo).toMatchObject({ esercizioId: 'cali_advanced_tuck_front_lever', serie: prima.serie, ripMin: 10, ripMax: 15, skill: 'front_lever' })
      expect(nuovo.sedute[i].esercizi.filter((pr) => pr.ruolo !== 'skill')).toEqual(s.esercizi.filter((pr) => pr.ruolo !== 'skill'))
    })
    expect(avanzaSkillNelPiano(piano, 'front_lever', 9)).toBe(piano)
  })
  it('se il nuovo passo è già in seduta (es. come propedeutica) toglie il doppione', () => {
    const pr = (esercizioId: string, ruolo?: Prescrizione['ruolo']): Prescrizione => ({ esercizioId, serie: 3, ripMin: 10, ripMax: 20, rir: 2, recuperoSec: 60, ...(ruolo ? { skill: 'planche' as const, ruolo } : {}) })
    const piano = { id: 'x', sedute: [{ nome: 'A', focus: [], esercizi: [pr('cali_pseudo_planche_push_up', 'skill'), pr('cali_planche_lean', 'propedeutica'), pr('Pushups')] }] } as unknown as Piano
    // finto: lo "step" 0 è il planche lean; portiamo la skill al passo 0 partendo da un piano con il lean come propedeutica
    const nuovo = avanzaSkillNelPiano(piano, 'planche', 0)
    const ids = nuovo.sedute[0].esercizi.map((x) => x.esercizioId)
    expect(ids).toEqual(['cali_planche_lean', 'Pushups'])
  })
})


// ---------------------------------------------------------------------------
// Revisione del personal trainer (fix round 1)
// ---------------------------------------------------------------------------
const ATTIVAZIONE = new Set(['Scapular_Pull-Up', 'cali_active_hang', 'cali_hollow_body', 'cali_condizionamento_polsi', 'cali_dead_hang'])
const diAttivazione = (id: string) => ATTIVAZIONE.has(id) || es(id).categoria === 'stretching' || es(id).gruppo === 'mobilita'
const conSkillId = (s: Piano['sedute'][number], id: SkillId) => s.esercizi.some((pr) => pr.skill === id && (pr.ruolo === 'skill' || (pr.ruolo === 'propedeutica' && !diAttivazione(pr.esercizioId))))
const serieGruppo = (piano: Piano, g: string) => generici(piano).filter((pr) => es(pr.esercizioId).gruppo === g && es(pr.esercizioId).pattern !== 'pliometria').reduce((a, pr) => a + pr.serie, 0)

describe('revisione PT: blocco skill', () => {
  it('T8: attivazione prima del passo, propedeutiche di forza e potenziamento dopo', () => {
    for (const [id, passo] of [['planche', 1], ['front_lever', 1], ['verticale', 1], ['l_sit', 1], ['bandiera', 0]] as const) {
      const p = conSkill({ dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, [id])
      for (let indice = 0; indice < 4; indice++) {
        const b = bloccoSkill(SKILL[id], passo, p, 1, { indice })
        const iPasso = b.findIndex((pr) => pr.ruolo === 'skill')
        expect(iPasso, id).toBeGreaterThanOrEqual(0)
        b.forEach((pr, i) => {
          if (pr.ruolo === 'propedeutica' && diAttivazione(pr.esercizioId)) expect(i, `${id} ${pr.esercizioId}`).toBeLessThan(iPasso)
          else if (pr.ruolo !== 'skill') expect(i, `${id} ${pr.esercizioId}`).toBeGreaterThan(iPasso)
        })
      }
    }
  })

  it('T6: al livello -1 c\'è sempre un esercizio di forza specifico della skill, non solo mobilità', () => {
    const base: Partial<Record<SkillId, string>> = { planche: 'cali_planche_lean', verticale: 'cali_pike_hold', front_lever: 'cali_front_lever_raise', pistol_squat: 'Single-Leg_High_Box_Squat', l_sit: 'cali_support_hold' }
    for (const [id, x] of Object.entries(base) as [SkillId, string][]) {
      const p = conSkill({ dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, [id])
      for (const breve of [false, true]) {
        const b = bloccoSkill(SKILL[id], -1, p, 1, { breve })
        expect(b.map((pr) => pr.esercizioId), `${id} breve=${breve}`).toContain(x)
        expect(b.some((pr) => !diAttivazione(pr.esercizioId)), id).toBe(true)
      }
    }
    const pike = bloccoSkill(SKILL.verticale, -1, conSkill({}, ['verticale']), 1).find((pr) => pr.esercizioId === 'cali_pike_hold')!
    expect(pike).toMatchObject({ ripMin: 10, ripMax: 20, serie: 3 })
  })

  it('T3: skill a braccia tese 2–3 volte a settimana, mai in sedute consecutive (4+ giorni); la verticale 3–5 pratiche', () => {
    for (const giorni of [2, 3, 4, 5, 6] as const) {
      for (const id of ['planche', 'front_lever', 'l_sit', 'back_lever'] as const) {
        const p = conSkill({ giorni, dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, [id])
        const piano = generaPiano(p, ESERCIZI, undefined, { [id]: 1 })
        const idx = piano.sedute.map((s, i) => (conSkillId(s, id) ? i : -1)).filter((i) => i >= 0)
        expect(idx.length, `${id} ${giorni}gg`).toBeGreaterThanOrEqual(2)
        expect(idx.length, `${id} ${giorni}gg`).toBeLessThanOrEqual(3)
        if (giorni >= 4) for (let k = 1; k < idx.length; k++) expect(idx[k] - idx[k - 1], `${id} ${giorni}gg ${idx}`).toBeGreaterThan(1)
      }
      const pv = conSkill({ giorni, dotazione: ['corpo_libero'] }, ['verticale'])
      const pianoV = generaPiano(pv, ESERCIZI, undefined, { verticale: 1 })
      const nV = pianoV.sedute.filter((s) => conSkillId(s, 'verticale')).length
      expect(nV, `verticale ${giorni}gg`).toBeGreaterThanOrEqual(Math.min(3, giorni))
      expect(nV).toBeLessThanOrEqual(5)
      for (const s of pianoV.sedute) expect(minutiStimati(s), `${s.nome} ${giorni}gg`).toBeLessThanOrEqual(pv.durataMin)
    }
    // caso del PT: 5 giorni, planche non su Lower + Push consecutivi
    const piano5 = generaPiano(conSkill({ giorni: 5, dotazione: ['corpo_libero', 'parallele'] }, ['planche']), ESERCIZI, undefined, { planche: 1 })
    const i5 = piano5.sedute.map((s, i) => (conSkillId(s, 'planche') ? i : -1)).filter((i) => i >= 0)
    for (let k = 1; k < i5.length; k++) expect(i5[k] - i5[k - 1]).toBeGreaterThan(1)
  })

  it('T2: tenute a braccia tese = mezza serie per il gruppo àncora; petto 8/10 con la planche va bene, quadricipiti mai sotto il minimo con il front lever', () => {
    for (const giorni of [3, 4, 5, 6] as const) {
      const pp = conSkill({ giorni, dotazione: ['corpo_libero', 'parallele'] }, ['planche'])
      const piano = generaPiano(pp, ESERCIZI, undefined, { planche: 1 })
      // petto: serie generiche + ½ per serie di planche + propedeutiche di forza e potenziamento per il petto (tenute ½)
      const blocco = tutte(piano).filter((pr) => pr.ruolo).reduce((a, pr) => {
        const e = es(pr.esercizioId)
        if (pr.ruolo === 'skill') return a + pr.serie * 0.5
        return e.gruppo === 'petto' && !diAttivazione(pr.esercizioId) ? a + pr.serie * (e.isometrico ? 0.5 : 1) : a
      }, 0)
      expect(serieGruppo(piano, 'petto') + blocco, `petto ${giorni}gg`).toBeGreaterThanOrEqual(8)
      expect(piano.avvisi.some((a) => /petto \(/.test(a)), piano.avvisi.join('\n')).toBe(false)
      // full body ×3: con 60 minuti il blocco non lascia spazio a tutti i gruppi al minimo (avviso); con 90 sì
      const pf = conSkill({ giorni, durataMin: giorni === 3 ? 90 : 60 }, ['front_lever'])
      const fl = generaPiano(pf, ESERCIZI, undefined, { front_lever: 1 })
      expect(serieGruppo(fl, 'quadricipiti'), `quadricipiti ${giorni}gg`).toBeGreaterThanOrEqual(10)
      expect(fl.avvisi.some((a) => /quadricipiti/.test(a)), fl.avvisi.join('\n')).toBe(false)
    }
  })

  it('C5: con tempo a sufficienza nessun avviso dà la colpa al blocco skill', () => {
    for (const giorni of [3, 4, 6] as const) for (const id of ['front_lever', 'planche', 'pistol_squat'] as const) {
      const piano = generaPiano(conSkill({ giorni, durataMin: 120, dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, [id]), ESERCIZI, undefined, { [id]: 1 })
      expect(piano.avvisi.some((a) => /blocco skill occupa/.test(a)), piano.avvisi.join('\n')).toBe(false)
    }
  })

  it('T4: con planche al massimo un pike/HSPU per seduta e deltoidi anteriori ≤ 20 serie equivalenti', () => {
    const PIKE = /pike|handstand|hspu|verticale/i
    for (const giorni of [3, 4, 5, 6] as const) {
      const p = conSkill({ giorni, esperienza: 'avanzato', dotazione: ['corpo_libero', 'parallele', 'manubri'] }, ['planche', 'verticale'])
      const piano = generaPiano(p, ESERCIZI, undefined, { planche: 2, verticale: 4 })
      for (const s of piano.sedute) {
        if (!s.esercizi.some((pr) => pr.skill === 'planche')) continue
        expect(s.esercizi.filter((pr) => pr.skill !== 'verticale' && PIKE.test(pr.esercizioId)).length, s.nome).toBeLessThanOrEqual(1)
      }
      const credito = tutte(piano).filter((pr) => pr.ruolo === 'skill').reduce((a, pr) => a + pr.serie * 0.5, 0)
      const fronte = serieGruppo(piano, 'spalle') + 0.5 * serieGruppo(piano, 'petto') + credito
      expect(fronte, `${giorni}gg`).toBeLessThanOrEqual(20.5)
    }
  })

  it('T9: skill saltata per infortunio: l\'avviso propone skill compatibili', () => {
    const p = conSkill({ infortuni: ['spalla'], dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, ['front_lever'])
    const piano = generaPiano(p, ESERCIZI, undefined, { front_lever: 1 })
    const a = piano.avvisi.find((x) => x.startsWith('Leva frontale'))!
    expect(a).toMatch(/Skill compatibili con le zone indicate: .*Pistol squat/)
    expect(a).not.toMatch(/Planche|Verticale|L-sit/)
  })
})

describe('revisione PT: schede complete a corpo libero (T1, T7)', () => {
  for (const giorni of [2, 3, 4, 5, 6] as const) for (const obiettivo of ['massa', 'forza', 'dimagrimento'] as const) {
    it(`solo corpo libero (${giorni}gg, ${obiettivo}): tirate ≥ spinte, femorali, polpacci e quadricipiti veri`, () => {
      for (const skill of [[], ['verticale'], ['pistol_squat']] as SkillId[][]) {
        const p: Profilo = { ...BASE, giorni, obiettivo, dotazione: ['corpo_libero'], skill }
        const piano = generaPiano(p, ESERCIZI, undefined, { verticale: 1, pistol_squat: 0 })
        const lista = tutte(piano).filter((pr) => pr.ruolo !== 'propedeutica' || !diAttivazione(pr.esercizioId))
        // serie equivalenti: tenute di planche e leve ½, le altre tenute del blocco (verticale, appoggi) sono sostegno statico
        const peso = (pr: Prescrizione) => (pr.ruolo && es(pr.esercizioId).isometrico ? (['planche', 'front_lever', 'back_lever'].includes(pr.skill ?? '') ? 0.5 : 0) : 1)
        const conta = (re: RegExp) => lista.filter((pr) => re.test(es(pr.esercizioId).pattern)).reduce((a, pr) => a + pr.serie * peso(pr), 0)
        expect(conta(/^tirata_/), `tirate vs spinte ${skill}`).toBeGreaterThanOrEqual(conta(/^spinta_/))
        expect(conta(/^tirata_/)).toBeGreaterThan(0)
        expect(serieGruppo(piano, 'femorali'), `femorali ${skill}`).toBeGreaterThan(0)
        expect(serieGruppo(piano, 'polpacci'), `polpacci ${skill}`).toBeGreaterThan(0)
        const quad = lista.filter((pr) => es(pr.esercizioId).gruppo === 'quadricipiti' && pr.esercizioId !== 'Bodyweight_Squat')
        expect(quad.length, `quadricipiti ${skill}`).toBeGreaterThan(0)
        for (const pr of tutte(piano)) expect(eseguibile(es(pr.esercizioId), p), pr.esercizioId).toBe(true)
      }
    })
  }

  it('T7: squat a corpo libero 15–25, nordic e glute-ham 3–6', () => {
    const tutti = [2, 3, 4, 5, 6].flatMap((giorni) => ['massa', 'forza', 'dimagrimento'].flatMap((obiettivo) =>
      ['principiante', 'intermedio', 'avanzato'].flatMap((esperienza) => tutte(generaPiano({ ...BASE, giorni, obiettivo, esperienza, dotazione: ['corpo_libero'] } as Profilo, ESERCIZI)))))
    const squat = tutti.filter((pr) => pr.esercizioId === 'Bodyweight_Squat' && !pr.ruolo)
    for (const pr of squat) expect(pr).toMatchObject({ ripMin: 15, ripMax: 25 })
    const nordic = tutti.filter((pr) => ['cali_nordic_curl', 'Natural_Glute_Ham_Raise'].includes(pr.esercizioId))
    expect(nordic.length).toBeGreaterThan(0)
    for (const pr of nordic) expect(pr).toMatchObject({ ripMin: 3, ripMax: 6 })
  })

  it('T7: forza con calisthenics: niente varianti sotto il proprio livello, nota per la zavorra', () => {
    for (const giorni of [3, 4, 6] as const) {
      const p: Profilo = { ...BASE, giorni, obiettivo: 'forza', esperienza: 'intermedio', dotazione: ['corpo_libero', 'sbarra', 'parallele'] }
      const piano = generaPiano(p, ESERCIZI)
      for (const pr of generici(piano)) expect(['Incline_Push-Up', 'Push-Ups_With_Feet_On_An_Exercise_Ball'], pr.esercizioId).not.toContain(pr.esercizioId)
      const zavorra = generici(piano).filter((pr) => ['sbarra', 'parallele'].includes(es(pr.esercizioId).attrezzo) && isCompostoTest(es(pr.esercizioId)))
      expect(zavorra.length).toBeGreaterThan(0)
      for (const pr of zavorra) expect(pr.nota, pr.esercizioId).toMatch(/zavorra/)
    }
  })
})

function isCompostoTest(e: Esercizio) { return e.multiarticolare && !['isolamento', 'core', 'mobilita', 'cardio'].includes(e.pattern) && !/scapular/i.test(e.nomeEn) }

describe('revisione 2', () => {
  it('I1: in palestra niente esercizi con oggetti di casa nella parte generica', () => {
    const casa = (id: string) => !!es(id).calisthenics && es(id).attrezzo === 'altro'
    for (const giorni of [2, 3, 4, 5, 6] as const) for (const obiettivo of ['massa', 'forza', 'dimagrimento'] as const)
      for (const esperienza of ['principiante', 'intermedio', 'avanzato'] as const) for (const seed of [1, 2, 3]) {
        for (const dotazione of [['palestra', 'corpo_libero'], ['palestra']] as Profilo['dotazione'][]) {
          const piano = generaPiano({ ...BASE, giorni, obiettivo, esperienza, dotazione }, ESERCIZI, seed)
          for (const pr of generici(piano)) expect(casa(pr.esercizioId), `${pr.esercizioId} ${giorni} ${obiettivo} ${esperienza}`).toBe(false)
        }
      }
  })
})

describe('storicoPasso (M1)', () => {
  const pr = (esercizioId: string, ruolo: Prescrizione['ruolo'], skill: SkillId = 'pistol_squat'): Prescrizione => ({ esercizioId, serie: 3, ripMin: 5, ripMax: 8, rir: 2, recuperoSec: 150, skill, ruolo })
  const piano = (id: string, esercizi: Prescrizione[], skillDal?: Piano['skillDal']) => ({ id, sedute: [{ nome: 'A', focus: [], esercizi }], skillDal }) as unknown as Piano
  const log = (id: string, pianoId: string, data: string, settimana = 1) => ({ id, pianoId, data, settimana, indiceSeduta: 0, completata: true, serie: [{ esercizioId: 'Single-Leg_High_Box_Squat', kg: 0, rip: 8, rir: 2 }] })
  it('solo sedute in cui l\'esercizio era il passo di quella skill, dopo l\'ultimo cambio di passo, niente scarico', () => {
    const piani = [
      piano('meno1', [pr('Single-Leg_High_Box_Squat', 'propedeutica')]),
      piano('altra', [pr('Single-Leg_High_Box_Squat', 'skill', 'l_sit')]),
      piano('ok', [pr('Single-Leg_High_Box_Squat', 'skill')], { pistol_squat: '2026-01-05' }),
    ]
    const l = [log('a', 'meno1', '2026-01-01'), log('b', 'altra', '2026-01-02'), log('c', 'ok', '2026-01-03'), log('d', 'ok', '2026-01-06'), log('e', 'ok', '2026-01-07', 5), log('f', 'sparito', '2026-01-08')]
    expect(storicoPasso(l, piani, 'pistol_squat', 'Single-Leg_High_Box_Squat')).toHaveLength(1)
  })
  it('avanzaSkillNelPiano con la data registra il cambio di passo', () => {
    const p = generaPiano(conSkill({ giorni: 3 }, ['front_lever']), ESERCIZI, 3, { front_lever: 0 })
    expect(avanzaSkillNelPiano(p, 'front_lever', 1, '2026-02-01').skillDal).toEqual({ front_lever: '2026-02-01' })
    expect(avanzaSkillNelPiano(p, 'front_lever', 1).skillDal).toBeUndefined()
  })
})

describe('revisione 2: minori', () => {
  const RIPOSO = 'Lascia almeno un giorno di riposo tra le sedute: le skill a braccia tese stressano i tendini.'
  it('M2: con 2–3 giorni e una skill a braccia tese, la spiegazione sul giorno di riposo', () => {
    for (const giorni of [2, 3] as const) {
      const piano = generaPiano(conSkill({ giorni, dotazione: ['corpo_libero', 'parallele'] }, ['planche']), ESERCIZI, undefined, { planche: 1 })
      expect(piano.spiegazioni.some((x) => x.testo === RIPOSO), `${giorni}gg`).toBe(true)
    }
    expect(generaPiano(conSkill({ giorni: 4 }, ['front_lever']), ESERCIZI, undefined, { front_lever: 1 }).spiegazioni.some((x) => x.testo === RIPOSO)).toBe(false)
    expect(generaPiano(conSkill({ giorni: 3 }, ['pistol_squat']), ESERCIZI, undefined, { pistol_squat: 1 }).spiegazioni.some((x) => x.testo === RIPOSO)).toBe(false)
  })

  it('M4: le skill compatibili suggerite rispettano il livello minimo', () => {
    const p = conSkill({ esperienza: 'principiante', infortuni: ['ginocchio'], dotazione: ['corpo_libero', 'sbarra', 'parallele'] }, ['pistol_squat'])
    const a = generaPiano(p, ESERCIZI, undefined, { pistol_squat: 1 }).avvisi.find((x) => x.startsWith('Pistol squat'))!
    expect(a).toMatch(/Skill compatibili con le zone indicate: Verticale, L-sit fino al V-sit\./)
  })

  it('M3: se la seduta non ci starebbe nemmeno senza il blocco, la colpa non è del blocco skill', () => {
    const piano = generaPiano(conSkill({ giorni: 2, durataMin: 30 }, ['front_lever']), ESERCIZI, undefined, { front_lever: 1 })
    const vol = piano.avvisi.filter((a) => a.startsWith('Volume'))
    expect(vol.length).toBeGreaterThan(0)
    expect(vol.some((a) => /blocco skill occupa/.test(a)), vol.join('\n')).toBe(false)
    expect(vol.some((a) => /30 minuti/.test(a)), vol.join('\n')).toBe(true)
  })
})

describe('motivoPassoDettaglio: distingue le zone d’infortunio dagli altri motivi', () => {
  const finta = (passi: string[], propedeutiche: string[] = []) => ({ ...SKILL.verticale, passi: passi.map((esercizioId) => ({ esercizioId, obiettivo: { tipo: 'ripetizioni' as const, min: 3, max: 5 } })), propedeutiche })
  const soloCorpo: Profilo = { ...BASE, dotazione: ['corpo_libero'] }
  it('zona: il passo carica una zona indicata', () => {
    const m = motivoPassoDettaglio(SKILL.verticale, 4, { ...BASE, infortuni: ['gomito'] })
    expect(m).toEqual({ testo: expect.stringMatching(/carica una zona che hai indicato/), zona: true })
  })
  it('attrezzi: il passo richiede un attrezzo che manca', () => {
    expect(motivoPassoDettaglio(finta(['Barbell_Squat']), 0, soloCorpo)).toEqual({ testo: expect.stringMatching(/richiede attrezzi che non hai/), zona: false })
  })
  it('catalogo: il passo non esiste', () => {
    expect(motivoPassoDettaglio(finta(['nonesiste']), 0, soloCorpo)).toEqual({ testo: 'il passo attuale non è nel catalogo', zona: false })
  })
  it('livello -1: zona solo se una propedeutica è bloccata da un infortunio', () => {
    expect(motivoPassoDettaglio(finta(['Pushups'], ['Barbell_Squat']), -1, soloCorpo)?.zona).toBe(false)
    expect(motivoPassoDettaglio(finta(['Pushups'], ['cali_hspu_negativo']), -1, { ...soloCorpo, infortuni: ['gomito'] })?.zona).toBe(true)
    expect(motivoPassoDettaglio(SKILL.verticale, -1, BASE)).toBeUndefined()
  })
})

describe('revisione finale: avviso del passo escluso', () => {
  it('passo che carica una zona d’infortunio: riga sanitaria e skill compatibili, niente "Rifai il test"', () => {
    const p = conSkill({ infortuni: ['gomito'] }, ['verticale'])
    const a = generaPiano(p, ESERCIZI, undefined, { verticale: 4 }).avvisi.find((x) => x.startsWith('Verticale'))!
    expect(a).toMatch(/carica una zona che hai indicato/)
    expect(a).toMatch(/Riprendila solo con il via libera del medico o del fisioterapista/)
    expect(a).toMatch(/Skill compatibili con le zone indicate: Pistol squat\./)
    expect(a).not.toMatch(/Rifai il test/)
  })
  it('compatibili col livello minimo anche per il passo escluso', () => {
    const p = conSkill({ esperienza: 'principiante', infortuni: ['gomito'] }, ['verticale'])
    const a = generaPiano(p, ESERCIZI, undefined, { verticale: 4 }).avvisi.find((x) => x.startsWith('Verticale'))!
    expect(a).not.toMatch(/Planche|Leva|Muscle-up|Bandiera/)
  })
})

import { describe, it, expect } from 'vitest'
import { generaPiano, alternative, idoneoPrincipale, seedRigenera, type Piano } from './generatore'
import type { Esercizio, Profilo, Obiettivo, Dotazione, Livello, Gruppo } from '../types'
import dati from '../data/exercises.it.json'

const ES = dati as Esercizio[]
const byId = new Map(ES.map((e) => [e.id, e]))

const BASE: Profilo = {
  sesso: 'M', eta: 30, altezzaCm: 178, pesoKg: 78, obiettivo: 'massa', esperienza: 'intermedio',
  giorni: 4, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato',
}

const RANGE_IPERTROFIA: Record<Livello, [number, number]> = { principiante: [8, 10], intermedio: [10, 16], avanzato: [14, 20] }
const RANGE_FORZA: Record<Livello, [number, number]> = { principiante: [6, 8], intermedio: [8, 12], avanzato: [10, 14] }
const range = (o: Obiettivo, l: Livello) => (o === 'forza' ? RANGE_FORZA : RANGE_IPERTROFIA)[l]
const OBIETTIVI: Obiettivo[] = ['massa', 'dimagrimento', 'ricomposizione', 'forza']
const GIORNI = [2, 3, 4, 5, 6] as const
const DOTAZIONI: Dotazione[][] = [['palestra'], ['corpo_libero']]
const LIVELLI: Livello[] = ['principiante', 'intermedio', 'avanzato']

function serieSettimanali(piano: Piano): Partial<Record<Gruppo, number>> {
  const out: Partial<Record<Gruppo, number>> = {}
  for (const s of piano.sedute) for (const pr of s.esercizi) {
    const g = byId.get(pr.esercizioId)!.gruppo
    out[g] = (out[g] ?? 0) + pr.serie
  }
  return out
}

const isComposto = (e: Esercizio) =>
  e.multiarticolare && !['isolamento', 'core', 'mobilita', 'cardio'].includes(e.pattern)

describe('generaPiano – matrice obiettivo × giorni × dotazione × esperienza', () => {
  for (const obiettivo of OBIETTIVI) for (const giorni of GIORNI) for (const dotazione of DOTAZIONI) for (const esperienza of LIVELLI) {
    it(`${obiettivo} ${giorni}gg ${dotazione.join('+')} ${esperienza}`, () => {
      const p: Profilo = { ...BASE, obiettivo, giorni, dotazione, esperienza }
      const piano = generaPiano(p, ES)
      expect(piano.sedute.length).toBe(giorni)
      expect(piano.settimane).toBe(5)
      for (const s of piano.sedute) {
        expect(s.esercizi.length).toBeGreaterThanOrEqual(3)
        const ids = s.esercizi.map((x) => x.esercizioId)
        expect(new Set(ids).size).toBe(ids.length)
        for (const pr of s.esercizi) {
          expect(byId.has(pr.esercizioId)).toBe(true)
          expect(pr.serie).toBeGreaterThanOrEqual(2)
          expect(pr.serie).toBeLessThanOrEqual(5)
          expect(pr.ripMin).toBeLessThanOrEqual(pr.ripMax)
        }
      }
      const vol = serieSettimanali(piano)
      const [min, max] = range(obiettivo, esperienza)
      for (const g of ['petto', 'dorso', 'quadricipiti'] as Gruppo[]) {
        expect(vol[g] ?? 0, `${g}`).toBeGreaterThanOrEqual(min)
        expect(vol[g] ?? 0, `${g}`).toBeLessThanOrEqual(max)
      }
      if (obiettivo === 'dimagrimento') for (const s of piano.sedute) expect(s.cardio?.minuti).toBe(20)
      expect(piano.spiegazioni.length).toBeGreaterThan(0)
    })
  }
})

describe('generaPiano – regole', () => {
  it('palestra: tutti i gruppi maggiori nel range e allenati ≥2 volte a settimana con ≥3 giorni', () => {
    for (const giorni of [3, 4, 5, 6] as const) for (const esperienza of LIVELLI) {
      const piano = generaPiano({ ...BASE, giorni, esperienza }, ES)
      const vol = serieSettimanali(piano)
      const [min, max] = range('massa', esperienza)
      for (const g of ['petto', 'dorso', 'spalle', 'quadricipiti', 'femorali', 'glutei'] as Gruppo[]) {
        expect(vol[g] ?? 0, `${g} ${giorni} ${esperienza}`).toBeGreaterThanOrEqual(min)
        expect(vol[g] ?? 0, `${g} ${giorni} ${esperienza}`).toBeLessThanOrEqual(max)
        const freq = piano.sedute.filter((s) => s.esercizi.some((pr) => byId.get(pr.esercizioId)!.gruppo === g)).length
        expect(freq, `${g} freq ${giorni}`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('rispetta dotazione e livello', () => {
    const p: Profilo = { ...BASE, dotazione: ['manubri'], esperienza: 'principiante' }
    const piano = generaPiano(p, ES)
    for (const s of piano.sedute) for (const pr of s.esercizi) {
      const e = byId.get(pr.esercizioId)!
      if (e.gruppo === 'mobilita') continue
      expect(['manubri', 'corpo_libero']).toContain(e.attrezzo)
      expect(e.livello).toBe('principiante')
    }
  })

  it('infortuni spalla+ginocchio+schiena_bassa con corpo libero: nessuna zona vietata, schede complete, avvisi', () => {
    for (const obiettivo of OBIETTIVI) for (const giorni of GIORNI) for (const esperienza of LIVELLI) {
      const p: Profilo = { ...BASE, obiettivo, giorni, esperienza, dotazione: ['corpo_libero'], infortuni: ['spalla', 'ginocchio', 'schiena_bassa'] }
      const piano = generaPiano(p, ES)
      expect(piano.sedute.length).toBe(giorni)
      expect(piano.avvisi.length).toBeGreaterThan(0)
      expect(piano.avvisi.join(' ')).toMatch(/professionista sanitario/)
      for (const s of piano.sedute) {
        expect(s.esercizi.length).toBeGreaterThanOrEqual(3)
        const ids = s.esercizi.map((x) => x.esercizioId)
        expect(new Set(ids).size).toBe(ids.length)
        for (const pr of s.esercizi) {
          const z = byId.get(pr.esercizioId)!.zone
          expect(z.some((x) => p.infortuni.includes(x))).toBe(false)
        }
      }
    }
  })

  it('infortunio singolo in palestra: zona esclusa e avviso', () => {
    const p: Profilo = { ...BASE, infortuni: ['ginocchio'] }
    const piano = generaPiano(p, ES)
    for (const s of piano.sedute) for (const pr of s.esercizi) expect(byId.get(pr.esercizioId)!.zone).not.toContain('ginocchio')
    expect(piano.avvisi.length).toBeGreaterThan(0)
  })

  it('forza: 3–6 rip solo per il primo esercizio a pesi liberi di ogni pattern fondamentale, gli altri 6–10', () => {
    const PRINC = ['squat', 'hinge', 'spinta_orizzontale', 'spinta_verticale', 'tirata_orizzontale', 'tirata_verticale']
    const LIBERI = ['bilanciere', 'manubri', 'kettlebell', 'bilanciere_ez'] // il corpo libero non è mai "principale" (3–6)
    for (const dotazione of DOTAZIONI) for (const giorni of GIORNI) {
      const piano = generaPiano({ ...BASE, obiettivo: 'forza', dotazione, giorni }, ES)
      for (const s of piano.sedute) {
        const visti = new Set<string>()
        let pesanti = 0
        for (const pr of s.esercizi) {
          const e = byId.get(pr.esercizioId)!
          if (!isComposto(e) || e.pattern === 'pliometria' || e.pattern === 'olimpico') continue
          const principale = PRINC.includes(e.pattern) && LIBERI.includes(e.attrezzo) && !visti.has(e.pattern)
          if (principale) visti.add(e.pattern)
          if (/good ?morning/i.test(e.nomeEn)) { expect(pr.ripMin).toBeGreaterThanOrEqual(8); continue }
          // revisione PT (T7): squat a corpo libero 15–25, nordic e glute-ham 3–6
          if (/^bodyweight squat$/i.test(e.nomeEn)) { expect(pr).toMatchObject({ ripMin: 15, ripMax: 25 }); continue }
          if (/nordic|glute.?ham/i.test(e.nomeEn)) { expect(pr).toMatchObject({ ripMin: 3, ripMax: 6 }); continue }
          if (principale) {
            pesanti++
            expect(pr.ripMin).toBe(3)
            expect(pr.ripMax).toBeLessThanOrEqual(6)
            expect(pr.rir).toBeLessThanOrEqual(2)
            expect(pr.recuperoSec).toBeGreaterThanOrEqual(180)
            expect(pr.recuperoSec).toBeLessThanOrEqual(300)
          } else {
            expect(pr.ripMin, e.nomeEn).toBe(6)
            expect(pr.ripMax).toBe(10)
            expect(pr.recuperoSec).toBeGreaterThanOrEqual(120)
            expect(pr.recuperoSec).toBeLessThanOrEqual(180)
          }
        }
        if (dotazione[0] === 'palestra') expect(pesanti, s.nome).toBeGreaterThan(0)
      }
    }
  })

  it('forza: nessun esercizio a corpo libero prescritto a 3–6 ripetizioni', () => {
    for (const dotazione of DOTAZIONI) for (const giorni of GIORNI) for (const esperienza of LIVELLI) {
      const piano = generaPiano({ ...BASE, obiettivo: 'forza', dotazione, giorni, esperienza }, ES)
      for (const s of piano.sedute) for (const pr of s.esercizi) {
        const e = byId.get(pr.esercizioId)!
        if (e.attrezzo === 'corpo_libero' && isComposto(e) && e.pattern !== 'pliometria') expect(pr.ripMax, e.nomeEn).toBeGreaterThan(6)
      }
    }
  })

  it('forza in palestra (intermedio/avanzato): lo stacco da terra con bilanciere è in scheda', () => {
    for (const esperienza of ['intermedio', 'avanzato'] as Livello[]) for (const giorni of GIORNI) {
      const piano = generaPiano({ ...BASE, obiettivo: 'forza', esperienza, giorni }, ES)
      const ids = piano.sedute.flatMap((s) => s.esercizi.map((x) => x.esercizioId))
      expect(ids, `${esperienza} ${giorni}`).toContain('Barbell_Deadlift')
    }
    const conSchiena = generaPiano({ ...BASE, obiettivo: 'forza', infortuni: ['schiena_bassa'] }, ES)
    expect(conSchiena.sedute.flatMap((s) => s.esercizi.map((x) => x.esercizioId))).not.toContain('Barbell_Deadlift')
  })

  it('niente quasi-doppioni: mai due multiarticolari con stesso pattern e stesso attrezzo nella stessa seduta', () => {
    const firma = (e: Esercizio) => `${e.pattern}|${e.attrezzo}`
    for (const obiettivo of OBIETTIVI) for (const giorni of GIORNI) for (const esperienza of LIVELLI) for (const dotazione of [['palestra'], ['manubri'], ['corpo_libero']] as Dotazione[][]) {
      const p: Profilo = { ...BASE, obiettivo, giorni, esperienza, dotazione }
      const piano = generaPiano(p, ES)
      for (const s of piano.sedute) {
        const es = s.esercizi.map((pr) => byId.get(pr.esercizioId)!)
        expect(es.map((e) => e.nomeEn)).not.toContain('Kneeling Squat')
        const comp = es.filter(isComposto)
        const firme = comp.map(firma)
        if (dotazione[0] !== 'corpo_libero') {
          expect(new Set(firme).size, `${obiettivo} ${giorni} ${esperienza} ${dotazione} ${s.nome} ${firme}`).toBe(firme.length)
          continue
        }
        // corpo libero: un doppione è ammesso solo se il gruppo non offre alcuna alternativa idonea con firma diversa
        const presenti = new Set(firme)
        const usati = new Set(es.map((e) => e.id))
        for (const sig of presenti) {
          const doppi = comp.filter((e) => firma(e) === sig)
          if (doppi.length < 2) continue
          const g = doppi[0].gruppo
          const alternative = ES.filter((e) => e.gruppo === g && !usati.has(e.id) && idoneoPrincipale(e, p) && !(isComposto(e) && presenti.has(firma(e))))
          expect(alternative.map((e) => e.nomeEn), `${obiettivo} ${giorni} ${esperienza} ${s.nome} ${sig}`).toEqual([])
        }
      }
    }
  })

  it('con attrezzi caricabili niente esercizi a corpo libero per gli arti inferiori; pesi liberi prima delle macchine', () => {
    for (const dotazione of [['palestra'], ['manubri']] as Dotazione[][]) for (const giorni of GIORNI) {
      const piano = generaPiano({ ...BASE, dotazione, giorni }, ES)
      for (const s of piano.sedute) {
        const es = s.esercizi.map((pr) => byId.get(pr.esercizioId)!)
        expect(es.map((e) => e.id)).not.toContain('Bodyweight_Squat')
        for (let i = 1; i < es.length; i++) {
          const a = es[i - 1], b = es[i]
          if (a.gruppo === b.gruppo && isComposto(a) && isComposto(b) && ['cavi', 'macchine'].includes(a.attrezzo)) {
            expect(['bilanciere', 'manubri'], `${a.nomeEn} prima di ${b.nomeEn}`).not.toContain(b.attrezzo)
          }
        }
      }
    }
  })

  it('massa: composti 6–10, isolamento 10–15', () => {
    const piano = generaPiano(BASE, ES)
    for (const s of piano.sedute) for (const pr of s.esercizi) {
      const e = byId.get(pr.esercizioId)!
      if (/good ?morning/i.test(e.nomeEn)) { expect(pr.ripMin).toBeGreaterThanOrEqual(8); continue }
      // revisione PT (T7): squat a corpo libero 15–25, nordic e glute-ham 3–6
      if (/^bodyweight squat$/i.test(e.nomeEn)) { expect(pr).toMatchObject({ ripMin: 15, ripMax: 25 }); continue }
      if (/nordic|glute.?ham/i.test(e.nomeEn)) { expect(pr).toMatchObject({ ripMin: 3, ripMax: 6 }); continue }
      if (isComposto(e) && e.pattern !== 'pliometria' && e.pattern !== 'olimpico') { expect(pr.ripMin).toBe(6); expect(pr.ripMax).toBe(10) }
      if (e.pattern === 'isolamento') { expect(pr.ripMin).toBe(10); expect(pr.ripMax).toBe(15) }
    }
  })

  it('dimagrimento: cardio in coda e spiegazione passi', () => {
    const piano = generaPiano({ ...BASE, obiettivo: 'dimagrimento' }, ES)
    for (const s of piano.sedute) {
      expect(s.cardio).toBeDefined()
      expect(s.cardio!.minuti).toBe(20)
      expect(s.cardio!.tipo.length).toBeGreaterThan(0)
    }
    expect(piano.spiegazioni.map((x) => x.testo).join(' ')).toMatch(/8[–-]10k passi/)
  })

  it('dimagrimento con ginocchio: niente corsa, corda o HIIT', () => {
    for (const dotazione of DOTAZIONI) {
      const piano = generaPiano({ ...BASE, obiettivo: 'dimagrimento', dotazione, infortuni: ['ginocchio'] }, ES)
      for (const s of piano.sedute) expect(s.cardio!.tipo).not.toMatch(/Corsa|Corda|HIIT/)
    }
  })

  it('niente cardio per massa', () => {
    const piano = generaPiano(BASE, ES)
    for (const s of piano.sedute) expect(s.cardio).toBeUndefined()
  })

  it('spiegazioni con fonti', () => {
    const piano = generaPiano(BASE, ES)
    for (const sp of piano.spiegazioni) { expect(sp.testo.length).toBeGreaterThan(10); expect(sp.fonte.length).toBeGreaterThan(5) }
    expect(piano.spiegazioni.map((x) => x.fonte)).toContain('Schoenfeld et al. 2017 – volume e ipertrofia')
  })

  it('deterministico con lo stesso seed', () => {
    const a = generaPiano(BASE, ES, 42)
    const b = generaPiano(BASE, ES, 42)
    const strip = (p: Piano) => ({ ...p, id: '', creatoIl: '' })
    expect(strip(a)).toEqual(strip(b))
    const c = generaPiano(BASE, ES)
    const d = generaPiano(BASE, ES)
    expect(strip(c)).toEqual(strip(d))
  })

  it('profilo vuoto/strano: non lancia mai', () => {
    expect(() => generaPiano({ ...BASE, dotazione: [] }, ES)).not.toThrow()
    expect(() => generaPiano({ ...BASE, infortuni: ['spalla', 'gomito', 'polso', 'schiena_bassa', 'anca', 'ginocchio', 'caviglia', 'collo'] }, ES)).not.toThrow()
    expect(() => generaPiano(BASE, [])).not.toThrow()
  })

  it('avviso durata quando il volume minimo non entra nel tempo', () => {
    const piano = generaPiano({ ...BASE, giorni: 2, esperienza: 'avanzato', durataMin: 30 }, ES)
    expect(piano.avvisi.join(' ')).toMatch(/min/)
  })
})

describe('alternative', () => {
  it('stesso muscolo primario, attrezzatura consentita, niente zone infortunate, max 8', () => {
    const panca = byId.get('Barbell_Bench_Press_-_Medium_Grip')!
    const p: Profilo = { ...BASE, dotazione: ['manubri'] }
    const alt = alternative(panca, p, ES)
    expect(alt.length).toBeGreaterThan(0)
    expect(alt.length).toBeLessThanOrEqual(8)
    for (const a of alt) {
      expect(a.id).not.toBe(panca.id)
      expect(a.primari[0]).toBe(panca.primari[0])
      expect(['manubri', 'corpo_libero']).toContain(a.attrezzo)
    }
    const inf = alternative(panca, { ...BASE, infortuni: ['gomito'] }, ES)
    for (const a of inf) expect(a.zone).not.toContain('gomito')
  })
})

describe('rigenera', () => {
  const firma = (p: Piano) => JSON.stringify(p.sedute.map((s) => s.esercizi.map((e) => e.esercizioId)))
  it('con profilo invariato produce una scheda diversa (seed mescolato con l\'orario)', () => {
    const prima = firma(generaPiano(BASE, ES))
    expect(firma(generaPiano(BASE, ES))).toBe(prima) // prima generazione: deterministica dal profilo
    const ore = [1_764_800_000_000, 1_764_800_000_001, 1_764_900_123_456]
    expect(new Set(ore.map((t) => seedRigenera(BASE, t))).size).toBe(3)
    expect(ore.some((t) => firma(generaPiano(BASE, ES, seedRigenera(BASE, t))) !== prima)).toBe(true)
  })
})

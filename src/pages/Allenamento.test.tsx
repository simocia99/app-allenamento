// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Allenamento from './Allenamento'
import { db } from '../lib/db'
import type { Piano, Prescrizione } from '../lib/generatore'
import { leggiLivelliSkill } from '../lib/skill'

const pr = { esercizioId: 'Pushups', serie: 2, ripMin: 8, ripMax: 10, rir: 2, recuperoSec: 90 }
const PIANO: Piano = {
  id: 'p1', creatoIl: '2026-01-01', profilo: {} as never, split: 'AB', settimane: 5, spiegazioni: [], avvisi: [], attivo: true,
  sedute: [{ nome: 'Spinta', focus: [], esercizi: [pr] }],
}
const attesa = (ms: number) => new Promise((r) => setTimeout(r, ms))

beforeEach(async () => { for (const t of db.tables) await t.clear() })
afterEach(cleanup)

describe('Allenamento', () => {
  it('aprire la pagina non crea nessuna SedutaLog; la prima "Serie fatta" sì', async () => {
    await db.piani.put(PIANO)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    expect(await screen.findByRole('heading', { level: 1, name: 'Spinta' })).toBeInTheDocument()
    await attesa(50)
    expect(await db.sedute.count()).toBe(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Serie fatta' })[0])
    await attesa(50)
    const log = await db.sedute.toArray()
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ pianoId: 'p1', completata: false, indiceSeduta: 0 })
  })
})

describe('Allenamento – avanzamento skill', () => {
  const passo: Prescrizione = { esercizioId: 'cali_tuck_front_lever', serie: 3, ripMin: 10, ripMax: 15, rir: 2, recuperoSec: 150, skill: 'front_lever', ruolo: 'skill' }
  const prop: Prescrizione = { esercizioId: 'cali_hollow_body', serie: 2, ripMin: 20, ripMax: 30, rir: 2, recuperoSec: 60, skill: 'front_lever', ruolo: 'propedeutica' }
  const pianoSkill = (esercizi: Prescrizione[]): Piano => ({ ...PIANO, id: 'ps', sedute: [{ nome: 'Tirata', focus: [], esercizi }] })

  async function completaSerie(n: number) {
    for (let i = 0; i < n; i++) {
      fireEvent.click(screen.getAllByRole('button', { name: 'Serie fatta' })[0])
      await attesa(20)
    }
  }
  /** Scrive i secondi di ogni serie (il massimo va digitato) e la segna fatta. */
  async function registra(...valori: number[]) {
    for (let i = 0; i < valori.length; i++) {
      fireEvent.change(screen.getByRole('textbox', { name: `Secondi serie ${i + 1}` }), { target: { value: String(valori[i]) } })
      fireEvent.click(screen.getAllByRole('button', { name: 'Serie fatta' })[0])
      await attesa(20)
    }
  }
  /** Seduta precedente completata (settimana 1) con il passo registrato. */
  const precedente = (esercizioId: string, ...rips: number[]) =>
    db.sedute.put({ id: 'prev', pianoId: 'ps', data: '2026-01-01T10:00:00.000Z', settimana: 1, indiceSeduta: 0, completata: true, serie: rips.map((rip) => ({ esercizioId, kg: 0, rip, rir: 2 })) })
  const PROPOSTA = 'Hai superato Leva frontale raccolta (tuck front lever)! Passare a Leva frontale raccolta avanzata (advanced tuck)?'

  it('le serie del passo partono dal minimo: toccare "Serie fatta" non basta per avanzare', async () => {
    await db.piani.put(pianoSkill([passo]))
    await precedente('cali_tuck_front_lever', 15, 15, 15)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    expect(screen.getByRole('textbox', { name: 'Secondi serie 1' })).toHaveValue('10')
    await completaSerie(3)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
  })

  it('valore di partenza: l\'ultimo registrato se sotto il minimo', async () => {
    await db.piani.put(pianoSkill([passo]))
    await precedente('cali_tuck_front_lever', 7, 6, 6)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    expect(screen.getByRole('textbox', { name: 'Secondi serie 1' })).toHaveValue('7')
  })

  it('2 sedute di fila con ogni serie al massimo: propone il passo successivo; "Sì" salva il livello e aggiorna la scheda attiva', async () => {
    await db.piani.put(pianoSkill([passo]))
    await precedente('cali_tuck_front_lever', 15, 15, 15)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    expect(await screen.findByText('Skill · Leva frontale')).toBeInTheDocument()
    await registra(15, 15, 15)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByText(PROPOSTA)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sì' }))
    expect(await screen.findByText(/dalla prossima seduta lavori su Leva frontale raccolta avanzata/)).toBeInTheDocument()
    expect(await leggiLivelliSkill()).toEqual({ front_lever: 1 })
    const piano = await db.piani.get('ps')
    expect(piano!.sedute[0].esercizi[0]).toMatchObject({ esercizioId: 'cali_advanced_tuck_front_lever', serie: 3, ruolo: 'skill', skill: 'front_lever' })
    expect(await db.sedute.count()).toBe(2) // lo storico delle sedute resta
  })

  it('una sola seduta all\'obiettivo: nessuna proposta', async () => {
    await db.piani.put(pianoSkill([passo]))
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await registra(15, 15, 15)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
  })

  it('"Sì" non abbassa mai il livello salvato (test rifatto più in alto nel frattempo)', async () => {
    await db.piani.put(pianoSkill([passo]))
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { front_lever: 3 } })
    await precedente('cali_tuck_front_lever', 15, 15, 15)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await registra(15, 15, 15)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sì' }))
    await screen.findByText(/dalla prossima seduta lavori su/)
    expect(await leggiLivelliSkill()).toEqual({ front_lever: 3 })
    expect((await db.piani.get('ps'))!.sedute[0].esercizi[0].esercizioId).toBe('cali_straddle_front_lever')
  })

  it('"Non ancora": nessun cambiamento', async () => {
    await db.piani.put(pianoSkill([passo]))
    await precedente('cali_tuck_front_lever', 15, 15, 15)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await registra(15, 15, 15)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Non ancora' }))
    await waitFor(() => expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument())
    expect(await leggiLivelliSkill()).toEqual({})
    expect((await db.piani.get('ps'))!.sedute[0].esercizi[0].esercizioId).toBe('cali_tuck_front_lever')
  })

  it('sotto l\'obiettivo in una serie: nessuna proposta', async () => {
    await db.piani.put(pianoSkill([passo]))
    await precedente('cali_tuck_front_lever', 15, 15, 15)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await registra(15, 12, 15)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
  })

  it('storico: contano solo le sedute in cui l\'esercizio era il passo della skill (non la base di forza del livello -1)', async () => {
    const box: Prescrizione = { esercizioId: 'Single-Leg_High_Box_Squat', serie: 3, ripMin: 5, ripMax: 8, rir: 2, recuperoSec: 150, skill: 'pistol_squat', ruolo: 'skill' }
    // scheda vecchia: il box squat era la base di forza (propedeutica) del livello -1
    await db.piani.put({ ...PIANO, id: 'old', attivo: false, sedute: [{ nome: 'Gambe', focus: [], esercizi: [{ ...box, ruolo: 'propedeutica' }] }] })
    await db.sedute.put({ id: 'prev', pianoId: 'old', data: '2026-01-01T10:00:00.000Z', settimana: 1, indiceSeduta: 0, completata: true, serie: [8, 8, 8].map((rip) => ({ esercizioId: box.esercizioId, kg: 0, rip, rir: 2 })) })
    await db.piani.put(pianoSkill([box]))
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Pistol squat')
    for (let i = 0; i < 3; i++) {
      fireEvent.change(screen.getByRole('textbox', { name: `Ripetizioni serie ${i + 1}` }), { target: { value: '8' } })
      fireEvent.click(screen.getAllByRole('button', { name: 'Serie fatta' })[0])
      await attesa(20)
    }
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
  })

  it('storico: dopo un cambio di passo contano solo le sedute successive', async () => {
    await db.piani.put({ ...pianoSkill([passo]), skillDal: { front_lever: '2026-01-02T00:00:00.000Z' } })
    await precedente('cali_tuck_front_lever', 15, 15, 15) // 1 gennaio: prima del passo indietro
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await registra(15, 15, 15)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
  })

  it('2 sedute di fila sotto il minimo: propone (mai in automatico) di tornare al passo precedente', async () => {
    const passo1: Prescrizione = { ...passo, esercizioId: 'cali_advanced_tuck_front_lever' }
    await db.piani.put(pianoSkill([passo1]))
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { front_lever: 1 } })
    await precedente('cali_advanced_tuck_front_lever', 6, 5, 5)
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await registra(7, 6, 5)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByText(/Per due sedute di fila sei rimasto sotto 10 s/)).toBeInTheDocument()
    expect(await leggiLivelliSkill()).toEqual({ front_lever: 1 }) // nulla di automatico
    fireEvent.click(screen.getByRole('button', { name: 'Sì, torno indietro' }))
    expect(await screen.findByText(/dalla prossima seduta lavori su Leva frontale raccolta \(tuck/)).toBeInTheDocument()
    expect(await leggiLivelliSkill()).toEqual({ front_lever: 0 })
    expect((await db.piani.get('ps'))!.sedute[0].esercizi[0].esercizioId).toBe('cali_tuck_front_lever')
    expect((await db.piani.get('ps'))!.skillDal?.front_lever).toBeTruthy()
  })

  it('settimana 5 (scarico): nessuna proposta anche all\'obiettivo', async () => {
    await db.piani.put(pianoSkill([passo]))
    for (let i = 0; i < 4; i++) await db.sedute.put({ id: `s${i}`, pianoId: 'ps', data: `2026-01-0${i + 1}`, settimana: i + 1, indiceSeduta: 0, serie: [], completata: true })
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    expect(await screen.findByText('Settimana di scarico')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Serie fatta' })).toHaveLength(2)
    await completaSerie(2)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
  })

  it('livello -1 (solo propedeutiche): invito a provare il primo passo con il test', async () => {
    await db.piani.put(pianoSkill([prop]))
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await completaSerie(2)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('link', { name: 'Prova il primo passo' })).toHaveAttribute('href', '/profilo')
    expect(screen.getByText(/Leva frontale raccolta \(tuck front lever\)/)).toBeInTheDocument()
  })
})

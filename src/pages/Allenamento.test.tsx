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

  it('3 serie da 15 s: propone il passo successivo; "Sì" salva il livello e aggiorna la scheda attiva', async () => {
    await db.piani.put(pianoSkill([passo]))
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    expect(await screen.findByText('Skill · Leva frontale')).toBeInTheDocument()
    await completaSerie(3)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByText('Hai superato Tuck front lever! Passare ad Advanced tuck front lever?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sì' }))
    expect(await screen.findByText(/dalla prossima seduta lavori su Advanced tuck front lever/)).toBeInTheDocument()
    expect(await leggiLivelliSkill()).toEqual({ front_lever: 1 })
    const piano = await db.piani.get('ps')
    expect(piano!.sedute[0].esercizi[0]).toMatchObject({ esercizioId: 'cali_advanced_tuck_front_lever', serie: 3, ruolo: 'skill', skill: 'front_lever' })
    expect(await db.sedute.count()).toBe(1) // lo storico della seduta resta
  })

  it('"Non ancora": nessun cambiamento', async () => {
    await db.piani.put(pianoSkill([passo]))
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    await completaSerie(3)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Non ancora' }))
    await waitFor(() => expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument())
    expect(await leggiLivelliSkill()).toEqual({})
    expect((await db.piani.get('ps'))!.sedute[0].esercizi[0].esercizioId).toBe('cali_tuck_front_lever')
  })

  it('sotto l\'obiettivo: nessuna proposta', async () => {
    await db.piani.put(pianoSkill([passo]))
    render(<MemoryRouter><Allenamento /></MemoryRouter>)
    await screen.findByText('Skill · Leva frontale')
    fireEvent.change(screen.getByRole('textbox', { name: 'Secondi serie 1' }), { target: { value: '12' } })
    await completaSerie(3)
    fireEvent.click(screen.getByRole('button', { name: 'Termina allenamento' }))
    expect(await screen.findByRole('heading', { name: /Allenamento completato/ })).toBeInTheDocument()
    expect(screen.queryByText(/Hai superato/)).not.toBeInTheDocument()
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
    expect(screen.getByText(/Tuck front lever/)).toBeInTheDocument()
  })
})

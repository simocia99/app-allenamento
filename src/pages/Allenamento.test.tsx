// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Allenamento from './Allenamento'
import { db } from '../lib/db'
import type { Piano } from '../lib/generatore'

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

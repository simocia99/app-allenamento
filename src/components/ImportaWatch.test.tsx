// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ImportaWatch from './ImportaWatch'
import { db, type SedutaLog } from '../lib/db'
import { ESEMPIO_WATCH } from '../lib/watch'

const seduta = (id: string, data: string, i = 0): SedutaLog => ({ id, pianoId: 'p1', data, settimana: 1, indiceSeduta: i, serie: [], completata: true })
const monta = (onImportato?: () => void) => render(<MemoryRouter><ImportaWatch onImportato={onImportato} /></MemoryRouter>)
const appunti = (v: unknown) => Object.defineProperty(navigator, 'clipboard', { value: v, configurable: true })
const tocca = () => fireEvent.click(screen.getByRole('button', { name: 'Importa dati dal Watch' }))

beforeEach(async () => {
  for (const t of db.tables) await t.clear()
  await db.piani.put({ id: 'p1', creatoIl: '2026-01-01', attivo: true, settimane: 5, split: 'AB', spiegazioni: [], avvisi: [], profilo: {} as never,
    sedute: [{ nome: 'Spinta', focus: [], esercizi: [] }, { nome: 'Gambe', focus: [], esercizi: [] }] } as never)
})
afterEach(() => { cleanup(); appunti(undefined) })

describe('ImportaWatch', () => {
  it('appunti validi: messaggio di successo con valori arrotondati e peso', async () => {
    await db.sedute.put(seduta('s1', '2026-12-04T09:30:00Z'))
    appunti({ readText: vi.fn().mockResolvedValue(ESEMPIO_WATCH) })
    const on = vi.fn()
    monta(on)
    tocca()
    expect(await screen.findByText(/Battito medio 128 bpm · max 171 · 357 kcal/)).toBeInTheDocument()
    expect(screen.getByText('Peso aggiornato: 80,2 kg')).toBeInTheDocument()
    expect(on).toHaveBeenCalled()
    expect((await db.sedute.get('s1'))?.watch?.fcMedia).toBe(128.4)
  })
  it('readText assente: textarea e Importa funzionano', async () => {
    await db.sedute.put(seduta('s1', '2026-12-04T09:30:00Z'))
    appunti(undefined)
    monta()
    tocca()
    const area = await screen.findByLabelText('Incolla qui il testo del Comando')
    fireEvent.change(area, { target: { value: ESEMPIO_WATCH } })
    fireEvent.click(screen.getByRole('button', { name: 'Importa' }))
    expect(await screen.findByText(/Battito medio 128 bpm/)).toBeInTheDocument()
  })
  it('readText rifiutato: compare la textarea', async () => {
    appunti({ readText: vi.fn().mockRejectedValue(new Error('negato')) })
    monta()
    tocca()
    expect(await screen.findByLabelText('Incolla qui il testo del Comando')).toBeInTheDocument()
  })
  it('errore di parse: role alert', async () => {
    appunti({ readText: vi.fn().mockResolvedValue('ciao') })
    monta()
    tocca()
    const a = await screen.findByRole('alert')
    expect(a).toHaveTextContent('Negli appunti non ci sono dati del Watch')
  })
  it('nessuna seduta vicina: elenco da scegliere e importa sulla scelta', async () => {
    await db.sedute.put(seduta('s1', '2026-11-20T09:30:00Z', 1))
    appunti({ readText: vi.fn().mockResolvedValue(ESEMPIO_WATCH) })
    monta()
    tocca()
    const b = await screen.findByRole('button', { name: /Gambe/ })
    fireEvent.click(b)
    await waitFor(() => expect(screen.getByText(/Battito medio 128 bpm/)).toBeInTheDocument())
    expect((await db.sedute.get('s1'))?.watch?.kcal).toBe(356.7)
  })
  it('scegli vuoto: messaggio dedicato', async () => {
    appunti({ readText: vi.fn().mockResolvedValue(ESEMPIO_WATCH) })
    monta()
    tocca()
    expect(await screen.findByText('Nessuna seduta completata da collegare. Registra prima un allenamento.')).toBeInTheDocument()
  })
  it('errore da textarea: testo conservato', async () => {
    appunti(undefined)
    monta()
    tocca()
    const area = await screen.findByLabelText('Incolla qui il testo del Comando')
    fireEvent.change(area, { target: { value: 'ciao' } })
    fireEvent.click(screen.getByRole('button', { name: 'Importa' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('Incolla qui il testo del Comando')).toHaveValue('ciao')
  })
  it('il successo dice a quale seduta è collegato', async () => {
    await db.sedute.put(seduta('s1', '2026-12-04T09:30:00Z'))
    appunti({ readText: vi.fn().mockResolvedValue(ESEMPIO_WATCH) })
    monta()
    tocca()
    expect(await screen.findByText(/Collegato a: .*Spinta/)).toBeInTheDocument()
  })
  it('"Incolla a mano" è sempre disponibile e dopo un errore la textarea compare con il testo', async () => {
    appunti({ readText: vi.fn().mockResolvedValue('ciao') })
    monta()
    tocca()
    await screen.findByRole('alert')
    expect(await screen.findByLabelText('Incolla qui il testo del Comando')).toBeInTheDocument()
    cleanup()
    appunti({ readText: vi.fn().mockResolvedValue(ESEMPIO_WATCH) })
    monta()
    fireEvent.click(screen.getByRole('button', { name: 'Incolla a mano' }))
    expect(screen.getByLabelText('Incolla qui il testo del Comando')).toHaveFocus()
  })
  it('errore e scegli offrono Chiudi', async () => {
    const chiudi = vi.fn()
    appunti({ readText: vi.fn().mockResolvedValue('ciao') })
    render(<MemoryRouter><ImportaWatch onChiudi={chiudi} /></MemoryRouter>)
    tocca()
    await screen.findByRole('alert')
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
    expect(chiudi).toHaveBeenCalled()
  })
})

// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from './Home'
import { db, type ProfiloRecord, type SedutaLog } from '../lib/db'
import { ESEMPIO_WATCH } from '../lib/watch'
import type { Piano } from '../lib/generatore'

const PROF: ProfiloRecord = { id: 'me', aggiornatoIl: '2026-01-01', nome: 'Anna', sesso: 'F', eta: 30, altezzaCm: 168, pesoKg: 60, obiettivo: 'ricomposizione', esperienza: 'intermedio', giorni: 2, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato' }
const pr = { esercizioId: 'Pushups', serie: 3, ripMin: 8, ripMax: 10, rir: 2, recuperoSec: 90 }
const PIANO: Piano = {
  id: 'p1', creatoIl: '2026-01-01', profilo: PROF, split: 'AB', settimane: 5, spiegazioni: [], avvisi: [], attivo: true,
  sedute: [{ nome: 'Spinta', focus: [], esercizi: [pr] }, { nome: 'Gambe', focus: [], esercizi: [pr] }],
}
const fatta = (i: number): SedutaLog => ({ id: `s${i}`, pianoId: 'p1', data: `2026-01-${String(i + 1).padStart(2, '0')}T10:00:00Z`, settimana: 1, indiceSeduta: i % 2, serie: [], completata: true })
const monta = () => render(<MemoryRouter><Home profilo={PROF} /></MemoryRouter>)
const hero = async () => (await screen.findByRole('region', { name: /allenamento/i }))

beforeEach(async () => { for (const t of db.tables) await t.clear() })
afterEach(cleanup)

describe('Home – Prossimo allenamento', () => {
  it('senza sedute completate: prima seduta, settimana 1 di 5', async () => {
    await db.piani.put(PIANO)
    monta()
    const h = await hero()
    expect(h).toHaveTextContent('Prossimo allenamento')
    expect(h).toHaveTextContent('Spinta')
    expect(h).toHaveTextContent('Settimana 1 di 5')
    expect(screen.getByRole('button', { name: 'Scorri per iniziare: Spinta' })).toBeInTheDocument()
  })
  it('il contatore delle settimane viene dalle sedute completate', async () => {
    await db.piani.put(PIANO)
    await db.sedute.bulkPut([0, 1, 2].map(fatta))
    monta()
    const h = await hero()
    expect(h).toHaveTextContent('Gambe')
    expect(h).toHaveTextContent('Settimana 2 di 5')
    expect(h).toHaveTextContent('Giorno 2 di 2')
  })
  it('settimana 5: etichetta "Scarico"', async () => {
    await db.piani.put(PIANO)
    await db.sedute.bulkPut(Array.from({ length: 8 }, (_, i) => fatta(i)))
    monta()
    const h = await hero()
    expect(h).toHaveTextContent('Scarico')
    expect(h).not.toHaveTextContent(/Settimana \d di 5/)
  })
  it('una seduta in corso ha la precedenza su posizione()', async () => {
    await db.piani.put(PIANO)
    await db.sedute.bulkPut([...[0, 1, 2].map(fatta), { id: 'aperta', pianoId: 'p1', data: '2026-01-10T10:00:00Z', settimana: 1, indiceSeduta: 0, serie: [], completata: false }])
    monta()
    const h = await hero()
    expect(h).toHaveTextContent('Allenamento in corso')
    expect(h).toHaveTextContent('Spinta')
    expect(h).toHaveTextContent('Settimana 1 di 5')
    expect(screen.getByRole('button', { name: 'Scorri per riprendere: Spinta' })).toBeInTheDocument()
  })
  it('piano senza sedute: niente crash, mostra "Genera la tua scheda"', async () => {
    await db.piani.put({ ...PIANO, sedute: [] })
    monta()
    expect(await screen.findByRole('link', { name: /Genera la tua scheda/ })).toHaveAttribute('href', '/scheda')
  })
})

describe('Home – importazione Watch', () => {
  const oreFa = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
  const watch = { fcMedia: 120, fcMax: 150, fcMin: 80, kcal: 300, campioni: 100, fine: '2026-01-01T10:00:00Z', importatoIl: '2026-01-01T11:00:00Z' }
  it('visibile con seduta completata entro 12 ore senza watch', async () => {
    await db.piani.put(PIANO)
    await db.sedute.put({ ...fatta(0), data: oreFa(2) })
    monta()
    expect(await screen.findByRole('button', { name: 'Importa dati dal Watch' })).toBeInTheDocument()
  })
  it('nascosta se la seduta ha già watch', async () => {
    await db.piani.put(PIANO)
    await db.sedute.put({ ...fatta(0), data: oreFa(2), watch })
    monta()
    await hero()
    expect(screen.queryByRole('button', { name: 'Importa dati dal Watch' })).toBeNull()
  })
  it('nascosta dopo 12 ore', async () => {
    await db.piani.put(PIANO)
    await db.sedute.put({ ...fatta(0), data: oreFa(13) })
    monta()
    await hero()
    expect(screen.queryByRole('button', { name: 'Importa dati dal Watch' })).toBeNull()
  })
  it('dopo l\'importazione la card resta con il risultato finché non si tocca Fatto', async () => {
    await db.piani.put(PIANO)
    await db.sedute.put({ ...fatta(0), data: oreFa(1) })
    const testo = ESEMPIO_WATCH.replace(/fine=.*/, `fine=${new Date().toISOString()}`)
    Object.defineProperty(navigator, 'clipboard', { value: { readText: vi.fn().mockResolvedValue(testo) }, configurable: true })
    {
      monta()
      fireEvent.click(await screen.findByRole('button', { name: 'Importa dati dal Watch' }))
      expect(await screen.findByText(/Battito medio 128 bpm/)).toBeInTheDocument()
      await new Promise(r => setTimeout(r, 200))
      expect(screen.getByText(/Battito medio 128 bpm/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Fatto' }))
      expect(screen.queryByText(/Battito medio 128 bpm/)).toBeNull()
    }
  })
})

describe('Home – novità calisthenics', () => {
  const SOLO_CORPO = { ...PROF, dotazione: ['corpo_libero' as const] }
  const montaCon = (p: ProfiloRecord) => render(<MemoryRouter><Home profilo={p} /></MemoryRouter>)
  it('profilo con solo corpo libero: card che rimanda al profilo, chiudibile e ricordata', async () => {
    montaCon(SOLO_CORPO)
    expect(await screen.findByText('Novità: calisthenics')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Scegli l’attrezzatura' })).toHaveAttribute('href', '/profilo')
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi l’avviso' }))
    await waitFor(() => expect(screen.queryByText('Novità: calisthenics')).not.toBeInTheDocument())
    expect((await db.impostazioni.get('avvisoCaliVisto'))?.valore).toBe(true)
  })
  it('non compare se l’avviso è già stato visto o c’è un attrezzo', async () => {
    await db.impostazioni.put({ chiave: 'avvisoCaliVisto', valore: true })
    montaCon(SOLO_CORPO)
    await screen.findByText(/Non hai ancora una/)
    expect(screen.queryByText('Novità: calisthenics')).not.toBeInTheDocument()
    cleanup()
    await db.impostazioni.clear()
    montaCon({ ...SOLO_CORPO, dotazione: ['corpo_libero', 'sbarra'] })
    await screen.findByText(/Non hai ancora una/)
    expect(screen.queryByText('Novità: calisthenics')).not.toBeInTheDocument()
  })
  it('non compare con la palestra', async () => {
    monta()
    await screen.findByText(/Non hai ancora una/)
    expect(screen.queryByText('Novità: calisthenics')).not.toBeInTheDocument()
  })
})

describe('Home – card Calisthenics tra i gruppi', () => {
  it('porta al catalogo filtrato sul calisthenics', async () => {
    monta()
    const gruppi = await screen.findByRole('region', { name: 'Per gruppo muscolare' })
    const link = within(gruppi).getByRole('link', { name: /^Calisthenics: \d+ esercizi e 8 skill$/ })
    expect(link).toHaveAttribute('href', '/esercizi?cali=1')
  })
})

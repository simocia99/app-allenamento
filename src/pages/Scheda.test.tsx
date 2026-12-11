// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Scheda from './Scheda'
import { db, type ProfiloRecord } from '../lib/db'
import type { Piano } from '../lib/generatore'
import { leggiPianoAttivo } from '../lib/piano'
import { salvaLivelloSkill } from '../lib/skill'

const PROFILO: ProfiloRecord = {
  id: 'me', aggiornatoIl: '2026-01-01T00:00:00.000Z', sesso: 'M', eta: 30, altezzaCm: 178, pesoKg: 78, obiettivo: 'massa', esperienza: 'intermedio',
  giorni: 3, durataMin: 60, dotazione: ['corpo_libero', 'sbarra'], infortuni: [], attivita: 'moderato', skill: ['front_lever'],
}
const PIANO: Piano = {
  id: 'p1', creatoIl: '2026-02-01T00:00:00.000Z', profilo: PROFILO, split: 'Full body ×3', settimane: 5, spiegazioni: [], avvisi: [], attivo: true,
  sedute: [{
    nome: 'Full body A', focus: [], esercizi: [
      { esercizioId: 'cali_tuck_front_lever', serie: 4, ripMin: 10, ripMax: 15, rir: 2, recuperoSec: 150, skill: 'front_lever', ruolo: 'skill' },
      { esercizioId: 'cali_hollow_body', serie: 2, ripMin: 20, ripMax: 30, rir: 2, recuperoSec: 60, skill: 'front_lever', ruolo: 'propedeutica' },
      { esercizioId: 'Inverted_Row', serie: 3, ripMin: 6, ripMax: 10, rir: 2, recuperoSec: 120, skill: 'front_lever', ruolo: 'potenziamento' },
      { esercizioId: 'Pushups', serie: 3, ripMin: 6, ripMax: 10, rir: 2, recuperoSec: 120 },
    ],
  }],
}

beforeEach(async () => { for (const t of db.tables) await t.clear() })
afterEach(cleanup)

describe('Scheda – skill', () => {
  it('blocco etichettato "Skill" con il nome della skill; il passo non si sostituisce', async () => {
    await db.profilo.put(PROFILO)
    await db.piani.put(PIANO)
    render(<MemoryRouter><Scheda /></MemoryRouter>)
    expect(await screen.findAllByText('Skill · Leva frontale')).toHaveLength(2)
    expect(screen.getByText('Potenziamento · Leva frontale')).toBeInTheDocument()
    expect(screen.getByText(/4 × 10–15 s/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Sostituisci Leva frontale raccolta/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sostituisci Piegamenti|Sostituisci .*push/i })).toBeInTheDocument()
  })

  it('livello cambiato fuori dalla scheda (test rifatto): invita a rigenerare', async () => {
    await db.profilo.put(PROFILO)
    await db.piani.put(PIANO)
    await salvaLivelloSkill('front_lever', 2)
    render(<MemoryRouter><Scheda /></MemoryRouter>)
    expect(await screen.findByText(/Il livello di Leva frontale è cambiato/)).toBeInTheDocument()
  })

  it('livello oltre la scala (salvato da una versione vecchia): confrontato col passo normalizzato, nessun invito', async () => {
    await db.profilo.put(PROFILO)
    const ultimo = { ...PIANO.sedute[0].esercizi[0], esercizioId: 'cali_full_front_lever', ripMin: 5, ripMax: 10 }
    await db.piani.put({ ...PIANO, sedute: [{ ...PIANO.sedute[0], esercizi: [ultimo, ...PIANO.sedute[0].esercizi.slice(1)] }] })
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { front_lever: 99 } })
    render(<MemoryRouter><Scheda /></MemoryRouter>)
    await screen.findAllByText('Skill · Leva frontale')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByText(/è cambiato/)).not.toBeInTheDocument()
  })

  it('genera la scheda usando i livelli salvati', async () => {
    await db.profilo.put(PROFILO)
    await salvaLivelloSkill('front_lever', 1)
    render(<MemoryRouter><Scheda /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: 'Genera la mia scheda' }))
    await waitFor(async () => expect(await leggiPianoAttivo()).toBeTruthy())
    const piano = (await leggiPianoAttivo())!
    expect(piano.sedute.flatMap((s) => s.esercizi).some((pr) => pr.esercizioId === 'cali_advanced_tuck_front_lever' && pr.ruolo === 'skill')).toBe(true)
  })
})

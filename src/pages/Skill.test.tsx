// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Skill from './Skill'
import App from '../App'
import { db, type ProfiloRecord } from '../lib/db'
import { CHIAVE_LIVELLI_SKILL, leggiLivelliSkill } from '../lib/skill'
import { SKILL } from '../data/calisthenics'
import type { Piano } from '../lib/generatore'

const PROF: ProfiloRecord = { id: 'me', aggiornatoIl: '2026-01-01', nome: 'Anna', sesso: 'F', eta: 30, altezzaCm: 168, pesoKg: 60, obiettivo: 'ricomposizione', esperienza: 'intermedio', giorni: 3, durataMin: 60, dotazione: ['corpo_libero', 'sbarra'], infortuni: [], attivita: 'moderato', skill: ['planche'] }

const monta = (id: string) => render(
  <MemoryRouter initialEntries={[`/skill/${id}`]}><Routes><Route path="/skill/:id" element={<Skill />} /></Routes></MemoryRouter>,
)

beforeEach(async () => { window.scrollTo = vi.fn() as never; for (const t of db.tables) await t.clear() })
afterEach(cleanup)

describe('Skill – rotta', () => {
  it('/skill/:id è una rotta dell’app', async () => {
    await db.profilo.put(PROF)
    render(<MemoryRouter initialEntries={['/skill/planche']}><App /></MemoryRouter>)
    expect(await screen.findByRole('heading', { level: 1, name: /Planche/ })).toBeInTheDocument()
  })
})

describe('Skill – pagina', () => {
  it('id sconosciuto: "Skill non trovata" con link al catalogo calisthenics', () => {
    monta('boh')
    expect(screen.getByRole('heading', { level: 1, name: /Skill non trovata/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Vai al catalogo' })).toHaveAttribute('href', '/esercizi?cali=1')
  })

  it('mostra descrizione, attrezzi e la scala dei passi con obiettivi e link agli esercizi', async () => {
    monta('front_lever')
    expect(screen.getByRole('heading', { level: 1, name: /Leva frontale/ })).toBeInTheDocument()
    expect(screen.getByText(SKILL.front_lever.descrizione)).toBeInTheDocument()
    expect(screen.getByText('Sbarra o anelli')).toBeInTheDocument()
    const scala = screen.getByRole('list', { name: 'Passi della scala' })
    const passi = within(scala).getAllByRole('listitem')
    expect(passi).toHaveLength(SKILL.front_lever.passi.length)
    expect(within(passi[0]).getByRole('link')).toHaveAttribute('href', '/esercizio/cali_tuck_front_lever')
    expect(passi[0]).toHaveTextContent('3 × 10–15 s')
    expect(within(passi[0]).getByRole('img', { name: /Figura/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Propedeutiche' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Potenziamento' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Trazioni alla sbarra/ })).toHaveAttribute('href', '/esercizio/Pullups')
  })

  it('obiettivo a ripetizioni: "3 × 5–8" (per gamba nel pistol)', () => {
    monta('pistol_squat')
    const passi = within(screen.getByRole('list', { name: 'Passi della scala' })).getAllByRole('listitem')
    expect(passi[0]).toHaveTextContent('3 × 5–8 per gamba')
  })

  it('livello salvato: passo attuale evidenziato e "Rifai il test" apre il test con il fuoco dentro', async () => {
    await db.profilo.put(PROF)
    await db.impostazioni.put({ chiave: CHIAVE_LIVELLI_SKILL, valore: { planche: 1 } })
    monta('planche')
    const livello = await screen.findByRole('region', { name: 'Il tuo livello' })
    await within(livello).findByText(/Passo 2 di 5/)
    expect(livello).toHaveTextContent(/Tuck planche/i)
    const passi = within(screen.getByRole('list', { name: 'Passi della scala' })).getAllByRole('listitem')
    expect(passi[1]).toHaveAttribute('aria-current', 'step')
    fireEvent.click(within(livello).getByRole('button', { name: 'Rifai il test' }))
    const dialogo = screen.getByRole('dialog', { name: /Test iniziale: Planche/ })
    expect(dialogo).toContainElement(document.activeElement as HTMLElement)
  })

  it('livello -1: si parte dalle propedeutiche', async () => {
    await db.profilo.put(PROF)
    await db.impostazioni.put({ chiave: CHIAVE_LIVELLI_SKILL, valore: { planche: -1 } })
    monta('planche')
    const livello = await screen.findByRole('region', { name: 'Il tuo livello' })
    await within(livello).findByText(/propedeutiche/i)
  })

  it('senza livello: nessun passo attuale, si può fare il test e il livello viene salvato', async () => {
    await db.profilo.put(PROF)
    monta('planche')
    const livello = await screen.findByRole('region', { name: 'Il tuo livello' })
    expect(livello).toHaveTextContent(/Non hai ancora fatto il test/)
    fireEvent.click(within(livello).getByRole('button', { name: 'Fai il test' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^3\./ }))
    await waitFor(async () => expect((await leggiLivelliSkill()).planche).toBe(2))
    await within(livello).findByText(/Passo 3 di 5/)
  })

  it('skill non scelta nel profilo: lo dice e rimanda al Profilo', async () => {
    await db.profilo.put(PROF)
    monta('verticale')
    expect(await screen.findByText(/non è tra le skill scelte/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sceglila nel profilo' })).toHaveAttribute('href', '/profilo')
  })

  it('dopo il test, con una scheda attiva: invito a rigenerare la scheda', async () => {
    await db.profilo.put(PROF)
    await db.impostazioni.put({ chiave: CHIAVE_LIVELLI_SKILL, valore: { planche: 0 } })
    const piano: Piano = {
      id: 'p1', creatoIl: '2026-01-01', profilo: PROF, split: 'AB', settimane: 5, spiegazioni: [], avvisi: [], attivo: true,
      sedute: [{ nome: 'A', focus: [], esercizi: [{ esercizioId: 'cali_planche_lean', serie: 4, ripMin: 20, ripMax: 30, rir: 2, recuperoSec: 150, skill: 'planche', ruolo: 'skill' }] }],
    }
    await db.piani.put(piano)
    monta('planche')
    const livello = await screen.findByRole('region', { name: 'Il tuo livello' })
    await within(livello).findByText(/Passo 1 di 5/)
    expect(screen.queryByText(/rigenera la scheda/)).toBeNull()
    fireEvent.click(within(livello).getByRole('button', { name: 'Rifai il test' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^2\./ }))
    expect(await screen.findByText(/Il livello di Planche è cambiato: rigenera la scheda per applicarlo/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Vai alla scheda' })).toHaveAttribute('href', '/scheda')
  })
})

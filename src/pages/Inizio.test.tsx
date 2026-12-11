// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import Inizio from './Inizio'
import App from '../App'
import { db } from '../lib/db'
import type { Profilo } from '../types'

const P: Profilo = { nome: 'Anna', sesso: 'F', eta: 30, altezzaCm: 168, pesoKg: 60, obiettivo: 'ricomposizione', esperienza: 'intermedio', giorni: 3, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato' }

function Dove() { return <p data-testid="dove">{useLocation().pathname}</p> }
const monta = () => render(
  <MemoryRouter initialEntries={['/']}>
    <Routes><Route path="/" element={<Inizio />} /><Route path="*" element={<Dove />} /></Routes>
  </MemoryRouter>,
)

beforeEach(async () => { for (const t of db.tables) await t.clear() })
afterEach(cleanup)

describe('Inizio', () => {
  it('senza profilo mostra il benvenuto; "Inizia" porta al profilo', async () => {
    monta()
    expect(await screen.findByRole('heading', { level: 1, name: /Diventa la versione più forte di te/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Guarda come funziona/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Inizia' }))
    expect(screen.getByTestId('dove')).toHaveTextContent('/profilo')
  })

  it('con profilo e senza scheda: Home con saluto e "Genera la tua scheda"', async () => {
    await db.profilo.put({ ...P, id: 'me', aggiornatoIl: new Date().toISOString() })
    monta()
    expect(await screen.findByRole('link', { name: /Genera la tua scheda/ })).toHaveAttribute('href', '/scheda')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^(Buongiorno|Buon pomeriggio|Buonasera) Anna!$/)
    expect(screen.getByRole('list', { name: 'Questa settimana' }).children).toHaveLength(7)
    expect(screen.queryByRole('button', { name: /Inizia l’allenamento/ })).toBeNull()
  })
})

describe('App', () => {
  it('su "/" la barra non compare mentre il profilo è ancora in caricamento', async () => {
    await db.profilo.put({ ...P, id: 'me', aggiornatoIl: new Date().toISOString() })
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    // primo render: query del profilo non ancora risolta
    expect(screen.queryByRole('navigation', { name: 'Navigazione principale' })).toBeNull()
    expect(await screen.findByRole('navigation', { name: 'Navigazione principale' })).toBeInTheDocument()
  })

  it('nasconde la barra sul benvenuto e la mostra con il profilo; il catalogo è su /esercizi', async () => {
    const { unmount } = render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await screen.findByRole('link', { name: 'Inizia' })
    expect(screen.queryByRole('navigation', { name: 'Navigazione principale' })).toBeNull()
    unmount()
    await db.profilo.put({ ...P, id: 'me', aggiornatoIl: new Date().toISOString() })
    render(<MemoryRouter initialEntries={['/esercizi']}><App /></MemoryRouter>)
    const nav = await screen.findByRole('navigation', { name: 'Navigazione principale' })
    expect(nav.querySelectorAll('a')).toHaveLength(5)
    expect(screen.getByRole('link', { name: 'Esercizi' })).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByLabelText('Cerca esercizio')).toBeInTheDocument() // pagina caricata in lazy
  })

  describe('finestra desktop (≥1024px)', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', (q: string) => ({
        matches: q === '(min-width: 1024px)', media: q, onchange: null,
        addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
      }))
    })
    afterEach(() => { vi.unstubAllGlobals() })

    it('barra laterale con etichette, Scheda e Impostazioni; niente barra in basso', async () => {
      await db.profilo.put({ ...P, id: 'me', aggiornatoIl: new Date().toISOString() })
      render(<MemoryRouter initialEntries={['/scheda']}><App /></MemoryRouter>)
      const navs = await screen.findAllByRole('navigation', { name: 'Navigazione principale' })
      expect(navs).toHaveLength(1)
      const nav = navs[0]
      for (const nome of ['Home', 'Esercizi', 'Progressi', 'Allenamento', 'Profilo', 'Scheda', 'Impostazioni']) {
        expect(within(nav).getByRole('link', { name: nome })).toBeInTheDocument()
      }
      expect(within(nav).getByRole('link', { name: 'Scheda' })).toHaveAttribute('aria-current', 'page')
      expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
    })

    it('il benvenuto resta a tutto schermo, senza barra laterale', async () => {
      render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
      await screen.findByRole('link', { name: 'Inizia' })
      expect(screen.queryByRole('navigation', { name: 'Navigazione principale' })).toBeNull()
    })
  })
})

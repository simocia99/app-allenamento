// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Catalogo from './Catalogo'
import { perId } from '../data/esercizi'

afterEach(cleanup)

const righe = () => screen.getAllByTestId('riga-esercizio')

describe('Catalogo', () => {
  it('la ricerca "panca" mostra solo esercizi con "Panca"', () => {
    render(<MemoryRouter><Catalogo /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Cerca esercizio'), { target: { value: 'panca' } })
    const r = righe()
    expect(r.length).toBeGreaterThan(0)
    r.forEach((el) => {
      const id = el.getAttribute('data-id')!
      const e = perId.get(id)!
      expect(/panca|bench/i.test(e.nome + ' ' + e.nomeEn)).toBe(true)
    })
    expect(within(r[0]).getByRole('link')).toBeInTheDocument()
    expect(screen.getAllByText(/Panca/).length).toBeGreaterThan(0)
  })

  it('il filtro gruppo Petto mostra solo esercizi del petto', () => {
    render(<MemoryRouter><Catalogo /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Petto' }))
    const r = righe()
    expect(r.length).toBeGreaterThan(0)
    r.forEach((el) => expect(perId.get(el.getAttribute('data-id')!)!.gruppo).toBe('petto'))
  })

  it('legge i filtri dai parametri URL', () => {
    render(<MemoryRouter initialEntries={['/esercizi?gruppo=polpacci']}><Catalogo /></MemoryRouter>)
    righe().forEach((el) => expect(perId.get(el.getAttribute('data-id')!)!.gruppo).toBe('polpacci'))
  })
})

describe('Catalogo – mappa', () => {
  it('toccare un muscolo filtra per primari e azzera il gruppo', () => {
    render(<MemoryRouter initialEntries={['/esercizi?gruppo=petto']}><Catalogo /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: /mappa muscolare/ }))
    fireEvent.click(document.querySelector('[data-vista="retro"] [data-regione="ischiocrurali"]')!)
    const r = righe()
    expect(r.length).toBeGreaterThan(0)
    r.forEach((el) => expect(perId.get(el.getAttribute('data-id')!)!.primari).toContain('hamstrings'))
  })

  it('ignora ?regione e ?gruppo sconosciuti (nessun crash, lista completa)', () => {
    render(<MemoryRouter initialEntries={['/esercizi?regione=inesistente&gruppo=boh']}><Catalogo /></MemoryRouter>)
    expect(righe().length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Tutti' })).toHaveAttribute('aria-pressed', 'true')
  })
})

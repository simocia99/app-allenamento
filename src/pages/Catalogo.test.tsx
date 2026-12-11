// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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

describe('Catalogo – arrivo dalla Home', () => {
  it('state.cerca mette il fuoco sulla ricerca una volta e poi viene tolto', async () => {
    let stato: unknown = 'iniziale'
    function Spia() { stato = useLocation().state; return null }
    render(
      <MemoryRouter initialEntries={[{ pathname: '/esercizi', search: '?gruppo=petto', state: { cerca: true } }]}>
        <Routes><Route path="/esercizi" element={<><Catalogo /><Spia /></>} /></Routes>
      </MemoryRouter>,
    )
    expect(screen.getByLabelText('Cerca esercizio')).toHaveFocus()
    await waitFor(() => expect(stato).toBeNull())
    // il filtro nell'URL resta
    righe().forEach((el) => expect(perId.get(el.getAttribute('data-id')!)!.gruppo).toBe('petto'))
  })
})

describe('Catalogo – calisthenics', () => {
  it('?cali=1 mostra solo esercizi di calisthenics e le card delle skill', () => {
    render(<MemoryRouter initialEntries={['/esercizi?cali=1']}><Catalogo /></MemoryRouter>)
    expect(screen.getByRole('button', { name: 'Calisthenics' })).toHaveAttribute('aria-pressed', 'true')
    const r = righe()
    expect(r.length).toBeGreaterThan(20)
    r.forEach((el) => expect(perId.get(el.getAttribute('data-id')!)!.calisthenics).toBe(true))
    const skill = screen.getByRole('region', { name: 'Skill da imparare' })
    expect(within(skill).getByRole('link', { name: /Planche/ })).toHaveAttribute('href', '/skill/planche')
    expect(within(skill).getAllByRole('link')).toHaveLength(8)
  })

  it('il filtro si attiva e si toglie con il pulsante, e si combina con il gruppo', () => {
    render(<MemoryRouter><Catalogo /></MemoryRouter>)
    expect(screen.queryByRole('region', { name: 'Skill da imparare' })).toBeNull()
    const tutti = righe().length
    fireEvent.click(screen.getByRole('button', { name: 'Calisthenics' }))
    expect(screen.getByRole('region', { name: 'Skill da imparare' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dorso' }))
    righe().forEach((el) => {
      const e = perId.get(el.getAttribute('data-id')!)!
      expect(e.calisthenics && e.gruppo === 'dorso').toBe(true)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Calisthenics' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tutti' }))
    expect(righe().length).toBe(Math.min(tutti, 60))
  })

  it('le card delle skill seguono la ricerca e spariscono con un gruppo; "Tutti" toglie anche il calisthenics', () => {
    render(<MemoryRouter initialEntries={['/esercizi?cali=1']}><Catalogo /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Cerca esercizio'), { target: { value: 'lever' } })
    const skill = screen.getByRole('region', { name: 'Skill da imparare' })
    expect(within(skill).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/skill/front_lever', '/skill/back_lever'])
    fireEvent.change(screen.getByLabelText('Cerca esercizio'), { target: { value: 'verticale' } })
    expect(within(screen.getByRole('region', { name: 'Skill da imparare' })).getAllByRole('link')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('Cerca esercizio'), { target: { value: 'zzz' } })
    expect(screen.queryByRole('region', { name: 'Skill da imparare' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Cerca esercizio'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Dorso' }))
    expect(screen.queryByRole('region', { name: 'Skill da imparare' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Tutti' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Tutti' }))
    expect(screen.getByRole('button', { name: 'Calisthenics' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Tutti' })).toHaveAttribute('aria-pressed', 'true')
    expect(righe().some((el) => !perId.get(el.getAttribute('data-id')!)!.calisthenics)).toBe(true)
  })
})

// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import Manichino, { COLORE, contrasto, tempoPosa } from './Manichino'

function movimentoRidotto(ridotto: boolean) {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: ridotto && q.includes('reduce'), media: q, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  }))
}

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals() })

describe('tempoPosa', () => {
  it('sosta sul primo fotogramma, arriva al secondo e torna indietro', () => {
    expect(tempoPosa(0, 2)).toBe(0)
    expect(tempoPosa(300, 2)).toBe(0)
    expect(tempoPosa(1600, 2)).toBeCloseTo(1)
    expect(tempoPosa(1050, 2)).toBeGreaterThan(0.4)
    expect(tempoPosa(1050, 2)).toBeLessThan(0.6)
    expect(tempoPosa(3200, 2)).toBeCloseTo(0)
    expect(tempoPosa(500, 1)).toBe(0)
  })
  it('con più fotogrammi li attraversa tutti', () => {
    const vals = Array.from({ length: 120 }, (_, i) => tempoPosa(i * 100, 4))
    expect(Math.max(...vals)).toBeCloseTo(3)
    expect(Math.min(...vals)).toBe(0)
  })
})

describe('Manichino', () => {
  it('rende un svg accessibile con il titolo', () => {
    movimentoRidotto(false)
    render(<Manichino posa="l_sit" titolo="L-sit alle paralleline" />)
    const svg = screen.getByRole('img', { name: 'L-sit alle paralleline' })
    expect(svg.tagName.toLowerCase()).toBe('svg')
  })

  it('posa sconosciuta: messaggio al posto della figura', () => {
    movimentoRidotto(false)
    render(<Manichino posa="non_esiste" titolo="x" />)
    expect(screen.getByText('Figura non disponibile')).toBeInTheDocument()
  })

  it('colora muscoli principali e secondari e mostra la legenda', () => {
    movimentoRidotto(false)
    const { container } = render(<Manichino posa="full_planche" titolo="Planche" muscoli={{ primari: ['shoulders', 'chest'], secondari: ['triceps'] }} />)
    const fill = (m: string) => container.querySelector(`[data-muscolo="${m}"]`)?.getAttribute('fill')
    expect(fill('chest')).toBe('#dc2626')
    expect(fill('shoulders')).toBe('#dc2626')
    expect(fill('triceps')).toBe(COLORE.secondario)
    expect(fill('quadriceps')).not.toBe('#dc2626')
    expect(screen.getByText('Muscoli principali')).toBeInTheDocument()
    expect(screen.getByText('Muscoli secondari')).toBeInTheDocument()
  })

  it('senza muscoli niente legenda', () => {
    movimentoRidotto(false)
    render(<Manichino posa="full_planche" titolo="Planche" />)
    expect(screen.queryByText('Muscoli principali')).toBeNull()
  })

  it('animato: alterna i fotogrammi e si mette in pausa', () => {
    movimentoRidotto(false)
    vi.useFakeTimers()
    render(<Manichino posa="pike_push_up" titolo="Pike push-up" animato />)
    const svg = screen.getByRole('img', { name: 'Pike push-up' })
    expect(svg.getAttribute('data-t')).toBe('0.00')
    act(() => { vi.advanceTimersByTime(1600) })
    expect(Number(svg.getAttribute('data-t'))).toBeGreaterThan(0.9)
    const btn = screen.getByRole('button', { name: 'Pausa animazione' })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(btn)
    const fermo = svg.getAttribute('data-t')
    act(() => { vi.advanceTimersByTime(800) })
    expect(svg.getAttribute('data-t')).toBe(fermo)
    expect(screen.getByRole('button', { name: 'Pausa animazione' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('rispetta prefers-reduced-motion: nessuna animazione né pulsante', () => {
    movimentoRidotto(true)
    vi.useFakeTimers()
    render(<Manichino posa="pike_push_up" titolo="Pike push-up" animato />)
    const svg = screen.getByRole('img', { name: 'Pike push-up' })
    act(() => { vi.advanceTimersByTime(2000) })
    expect(svg.getAttribute('data-t')).toBe('0.00')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('tenuta isometrica (un fotogramma): ferma anche se animato', () => {
    movimentoRidotto(false)
    render(<Manichino posa="tuck_front_lever" titolo="Tuck front lever" animato />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('fotogramma fisso', () => {
    movimentoRidotto(false)
    render(<Manichino posa="pike_push_up" titolo="Pike" fotogramma={1} />)
    expect(screen.getByRole('img', { name: 'Pike' }).getAttribute('data-t')).toBe('1.00')
  })

  it('contrasto: principali e bordo dei secondari ≥ 3:1 sulla figura; i secondari hanno un contorno', () => {
    expect(contrasto(COLORE.primario, COLORE.pelle)).toBeGreaterThanOrEqual(3)
    expect(contrasto(COLORE.secondarioBordo, COLORE.pelle)).toBeGreaterThanOrEqual(3)
    movimentoRidotto(false)
    const { container } = render(<Manichino posa="full_planche" titolo="P" muscoli={{ primari: ['shoulders'], secondari: ['triceps'] }} />)
    expect(container.querySelector('[data-muscolo="triceps"]')?.getAttribute('stroke')).toBe(COLORE.secondarioBordo)
  })

  it('i muscoli del busto evidenziati restano visibili sopra il braccio vicino', () => {
    movimentoRidotto(false)
    const { container } = render(<Manichino posa="l_sit" titolo="L" muscoli={{ primari: ['abdominals'], secondari: [] }} />)
    expect(container.querySelector('[data-sopra="abdominals"]')).not.toBeNull()
    expect(container.querySelector('[data-sopra="chest"]')).toBeNull()
  })

  it('id del gradiente unici per ogni figura', () => {
    movimentoRidotto(false)
    const { container } = render(<><Manichino posa="l_sit" titolo="a" /><Manichino posa="l_sit" titolo="b" /></>)
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id)
    expect(new Set(ids).size).toBe(2)
  })

  it('lato lontano al 70% e vista frontale senza naso nelle bandiere', () => {
    movimentoRidotto(false)
    const { container } = render(<Manichino posa="bandiera" titolo="F" />)
    expect(container.querySelector('[data-lato="lontano"]')?.getAttribute('opacity')).toBe('0.7')
    expect(container.querySelector('[data-parte="naso"]')).toBeNull()
    cleanup()
    const r = render(<Manichino posa="l_sit" titolo="L" />)
    expect(r.container.querySelector('[data-parte="naso"]')).not.toBeNull()
  })

  it('la legenda sta sotto la figura, non sopra', () => {
    movimentoRidotto(false)
    render(<Manichino posa="l_sit" titolo="L" muscoli={{ primari: ['abdominals'], secondari: [] }} />)
    expect(screen.getByRole('list', { name: 'Legenda' }).className).not.toMatch(/absolute/)
  })
})


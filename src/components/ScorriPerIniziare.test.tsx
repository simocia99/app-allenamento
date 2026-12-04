// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ScorriPerIniziare from './ScorriPerIniziare'

afterEach(cleanup)

// jsdom non ha PointerEvent: basta un MouseEvent con pointerId
if (typeof window.PointerEvent === 'undefined') {
  class PE extends MouseEvent {
    pointerId: number
    constructor(t: string, init: PointerEventInit = {}) { super(t, init); this.pointerId = init.pointerId ?? 0 }
  }
  ;(window as unknown as { PointerEvent: typeof PE }).PointerEvent = PE
}

describe('ScorriPerIniziare', () => {
  it('è un pulsante: un tocco (o Invio/Spazio) avvia', () => {
    const fn = vi.fn()
    render(<ScorriPerIniziare ariaLabel="Inizia l’allenamento: Spinta" onCompleta={fn} />)
    const b = screen.getByRole('button', { name: 'Inizia l’allenamento: Spinta' })
    fireEvent.click(b)
    expect(fn).toHaveBeenCalledTimes(1)
  })
  it('un trascinamento lasciato a metà non avvia', () => {
    const fn = vi.fn()
    render(<ScorriPerIniziare ariaLabel="Inizia" onCompleta={fn} />)
    const b = screen.getByRole('button', { name: 'Inizia' })
    Object.defineProperty(b, 'clientWidth', { value: 300 })
    fireEvent.pointerDown(b, { button: 0, pointerId: 1, clientX: 10 })
    fireEvent.pointerMove(b, { pointerId: 1, clientX: 80 })
    fireEvent.pointerUp(b, { pointerId: 1, clientX: 80 })
    fireEvent.click(b)
    expect(fn).not.toHaveBeenCalled()
  })
})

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

function monta() {
  const fn = vi.fn()
  render(<ScorriPerIniziare dettaglio="Upper A" onCompleta={fn} />)
  const b = screen.getByRole('button', { name: 'Scorri per iniziare: Upper A' })
  Object.defineProperty(b, 'clientWidth', { value: 300 })
  return { fn, b }
}
/** Sequenza reale di un dito: pointerdown → move → up → click (detail 1). */
function trascina(b: HTMLElement, da: number, a: number) {
  fireEvent.pointerDown(b, { button: 0, pointerId: 1, clientX: da })
  fireEvent.pointerMove(b, { pointerId: 1, clientX: a })
  fireEvent.pointerUp(b, { pointerId: 1, clientX: a })
  fireEvent.click(b, { detail: 1 })
}

describe('ScorriPerIniziare', () => {
  it('il nome accessibile contiene il testo visibile', () => {
    const { b } = monta()
    expect(b).toHaveTextContent('Scorri per iniziare')
    expect(b).toHaveAccessibleName('Scorri per iniziare: Upper A')
  })
  it('un tocco semplice NON avvia', () => {
    const { fn, b } = monta()
    trascina(b, 10, 10)
    expect(fn).not.toHaveBeenCalled()
  })
  it('un trascinamento lasciato a metà non avvia', () => {
    const { fn, b } = monta()
    trascina(b, 10, 80)
    expect(fn).not.toHaveBeenCalled()
  })
  it('un trascinamento completo avvia una sola volta', () => {
    const { fn, b } = monta()
    trascina(b, 10, 400)
    expect(fn).toHaveBeenCalledTimes(1)
  })
  it('Invio/Spazio sul pulsante a fuoco (click con detail 0) avvia', () => {
    const { fn, b } = monta()
    b.focus()
    fireEvent.click(b, { detail: 0 })
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

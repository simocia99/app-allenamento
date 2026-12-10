// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TestSkill, { domandaTest } from './TestSkill'
import { SKILL } from '../data/calisthenics'

afterEach(cleanup)

describe('TestSkill', () => {
  it('dialogo con nome accessibile, passi con obiettivo e "Nessuno ancora"', () => {
    render(<TestSkill skill={SKILL.planche} onScegli={() => {}} onChiudi={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Test iniziale: Planche' })).toBeInTheDocument()
    expect(screen.getAllByRole('button').length).toBe(SKILL.planche.passi.length + 2) // passi + nessuno + annulla
    expect(screen.getByRole('button', { name: /Nessuno ancora/ })).toBeInTheDocument()
  })
  it('domanda: tenuta per le isometriche, ripetizione per le dinamiche', () => {
    expect(domandaTest(SKILL.planche)).toContain('almeno 5 secondi')
    expect(domandaTest(SKILL.muscle_up)).toContain('almeno 1 ripetizione pulita')
  })
  it('scelta passo, Esc, e il focus resta nel dialogo con Tab', () => {
    const scegli = vi.fn(), chiudi = vi.fn()
    render(<TestSkill skill={SKILL.planche} onScegli={scegli} onChiudi={chiudi} />)
    const pulsanti = screen.getAllByRole('button')
    expect(pulsanti[0]).toHaveFocus()
    pulsanti[pulsanti.length - 1].focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(pulsanti[0]).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(pulsanti[pulsanti.length - 1]).toHaveFocus()
    fireEvent.click(pulsanti[2])
    expect(scegli).toHaveBeenCalledWith(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(chiudi).toHaveBeenCalled()
  })
})

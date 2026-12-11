// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TestSkill from './TestSkill'
import { SKILL } from '../data/calisthenics'

afterEach(cleanup)

describe('TestSkill', () => {
  it('dialogo con nome accessibile, passi con obiettivo e "Nessuno ancora"', () => {
    render(<TestSkill skill={SKILL.planche} onScegli={() => {}} onChiudi={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Test iniziale: Planche' })).toBeInTheDocument()
    expect(screen.getAllByRole('button').length).toBe(SKILL.planche.passi.length + 2) // passi + nessuno + annulla
    expect(screen.getByRole('button', { name: /Nessuno ancora/ })).toBeInTheDocument()
  })
  it('domanda generica e soglia per ogni passo (secondi o ripetizioni)', () => {
    render(<TestSkill skill={SKILL.muscle_up} onScegli={() => {}} onChiudi={() => {}} />)
    const dlg = screen.getByRole('dialog')
    expect(dlg).toHaveTextContent('Qual è l’ultimo passo che riesci a fare?')
    expect(dlg).toHaveAttribute('aria-describedby')
    expect(document.getElementById(dlg.getAttribute('aria-describedby')!)).toHaveTextContent('ultimo passo')
    expect(dlg).toHaveTextContent('almeno 1 ripetizione pulita')
    cleanup()
    render(<TestSkill skill={SKILL.planche} onScegli={() => {}} onChiudi={() => {}} />)
    expect(screen.getByRole('dialog')).toHaveTextContent('tieni almeno 5 secondi')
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

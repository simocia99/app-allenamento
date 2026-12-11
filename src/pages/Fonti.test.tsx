// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Fonti from './Fonti'
import { FONTI_CALI } from '../data/calisthenics'

afterEach(cleanup)

describe('Fonti', () => {
  it('ha la sezione Calisthenics e skill con tutte le fonti e i link esterni', () => {
    render(<MemoryRouter><Fonti /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 2, name: 'Calisthenics e skill' })).toBeInTheDocument()
    for (const f of FONTI_CALI) expect(screen.getByText(f.titolo, { exact: false })).toBeInTheDocument()
    const oms = screen.getByRole('link', { name: /WHO guidelines/ })
    expect(oms).toHaveAttribute('href', 'https://www.who.int/publications/i/item/9789240015128')
    expect(oms).toHaveAttribute('rel', 'noopener noreferrer')
  })
})

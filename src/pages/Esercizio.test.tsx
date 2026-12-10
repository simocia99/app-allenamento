// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Esercizio from './Esercizio'
import { Route, Routes } from 'react-router-dom'

afterEach(cleanup)
const monta = (id: string) => render(
  <MemoryRouter initialEntries={[`/esercizio/${id}`]}><Routes><Route path="/esercizio/:id" element={<Esercizio />} /></Routes></MemoryRouter>,
)

describe('Esercizio', () => {
  it('aperto direttamente: il link indietro porta al catalogo /esercizi', () => {
    monta('Barbell_Squat')
    expect(screen.getByRole('link', { name: 'Esercizi' })).toHaveAttribute('href', '/esercizi')
  })
  it('esercizio inesistente: "Vai al catalogo" porta a /esercizi', () => {
    monta('nonesiste')
    expect(screen.getByRole('link', { name: 'Vai al catalogo' })).toHaveAttribute('href', '/esercizi')
  })
  it('esercizio di calisthenics senza foto: manichino con i muscoli, errori e sicurezza', () => {
    monta('cali_tuck_front_lever')
    expect(screen.getByRole('img', { name: /figura con i muscoli che lavorano/ })).toBeInTheDocument()
    expect(screen.queryByText('Immagine non disponibile')).toBeNull()
    expect(screen.getByText('Muscoli principali')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Errori e sicurezza' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Errori da evitare' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Per allenarti in sicurezza' })).toBeInTheDocument()
  })
})

// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import Profilo from './Profilo'
import { db } from '../lib/db'

function Dove() { return <p data-testid="dove">{useLocation().pathname}</p> }
const monta = () => render(
  <MemoryRouter initialEntries={['/profilo']}>
    <Routes><Route path="/profilo" element={<><Profilo /><Dove /></>} /><Route path="*" element={<Dove />} /></Routes>
  </MemoryRouter>,
)
function compila() {
  fireEvent.change(screen.getByLabelText('Come ti chiami?'), { target: { value: '  Anna  ' } })
  fireEvent.click(screen.getByRole('radio', { name: 'Femmina' }))
  fireEvent.change(screen.getByLabelText('Età'), { target: { value: '30' } })
  fireEvent.change(screen.getByLabelText('Altezza (cm)'), { target: { value: '168' } })
  fireEvent.change(screen.getByLabelText('Peso (kg)'), { target: { value: '60,5' } })
  fireEvent.click(screen.getByRole('radio', { name: 'Ricomposizione' }))
  fireEvent.click(screen.getByRole('radio', { name: 'Intermedio' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Palestra completa' }))
  fireEvent.change(screen.getByLabelText('Livello di attività quotidiana'), { target: { value: 'moderato' } })
}

beforeEach(async () => { for (const t of db.tables) await t.clear() })
afterEach(cleanup)

describe('Profilo', () => {
  it('primo salvataggio: salva il nome (ripulito) e porta alla Home "/"', async () => {
    monta()
    await screen.findByRole('heading', { name: /Parlaci di te/ })
    compila()
    fireEvent.click(screen.getByRole('button', { name: 'Salva profilo' }))
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent(/^\/$/), { timeout: 4000 })
    expect(await db.profilo.get('me')).toMatchObject({ nome: 'Anna', pesoKg: 60.5 })
  })
  it('profilo già esistente: il salvataggio resta sul Profilo', async () => {
    await db.profilo.put({ id: 'me', aggiornatoIl: 'x', nome: 'Anna', sesso: 'F', eta: 30, altezzaCm: 168, pesoKg: 60, obiettivo: 'massa', esperienza: 'intermedio', giorni: 3, durataMin: 60, dotazione: ['palestra'], infortuni: [], attivita: 'moderato' })
    monta()
    await screen.findByRole('heading', { name: /Il tuo profilo/ })
    await waitFor(() => expect(screen.getByLabelText('Età')).toHaveValue(30))
    fireEvent.change(screen.getByLabelText('Età'), { target: { value: '31' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salva profilo' }))
    expect(await screen.findByText('Profilo salvato.')).toBeInTheDocument()
    expect(screen.getByTestId('dove')).toHaveTextContent('/profilo')
    expect((await db.profilo.get('me'))?.eta).toBe(31)
  })
})

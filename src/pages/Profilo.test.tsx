// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('Profilo – calisthenics', () => {
  const salvato = { id: 'me' as const, aggiornatoIl: 'x', nome: 'Anna', sesso: 'F' as const, eta: 30, altezzaCm: 168, pesoKg: 60, obiettivo: 'massa' as const, esperienza: 'intermedio' as const, giorni: 3 as const, durataMin: 60, dotazione: ['corpo_libero' as const], infortuni: [], attivita: 'moderato' as const }
  async function apri(extra = {}) {
    await db.profilo.put({ ...salvato, ...extra })
    monta()
    await waitFor(() => expect(screen.getByLabelText('Età')).toHaveValue(30))
  }

  it('nuove voci di dotazione e avviso sbarra con solo corpo libero', async () => {
    await apri()
    for (const n of ['Sbarra per trazioni', 'Parallele', 'Paralleline', 'Anelli']) expect(screen.getByRole('checkbox', { name: n })).toBeInTheDocument()
    expect(screen.getByText(/Hai una sbarra per le trazioni\?/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sbarra per trazioni' }))
    expect(screen.queryByText(/Hai una sbarra per le trazioni\?/)).not.toBeInTheDocument()
  })

  it('skill non disponibili disabilitate con il motivo', async () => {
    await apri()
    expect(screen.getByRole('checkbox', { name: /Leva frontale/ })).toBeDisabled()
    expect(screen.getByText('Serve una sbarra o gli anelli', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Verticale/ })).toBeEnabled()
  })

  it('scelta di una skill: test, salvataggio del livello e del profilo', async () => {
    await apri()
    fireEvent.click(screen.getByRole('checkbox', { name: /Verticale/ }))
    const dlg = await screen.findByRole('dialog', { name: /Test iniziale: Verticale/ })
    expect(dlg).toHaveTextContent('Qual è l’ultimo passo che riesci a fare?')
    fireEvent.click(screen.getByRole('button', { name: /2\. .*muro/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(async () => expect((await db.impostazioni.get('livelliSkill'))?.valore).toEqual({ verticale: 1 }))
    fireEvent.click(screen.getByRole('button', { name: 'Salva profilo' }))
    expect(await screen.findByText('Profilo salvato.')).toBeInTheDocument()
    expect((await db.profilo.get('me'))?.skill).toEqual(['verticale'])
    expect(screen.getByRole('button', { name: /Rifai il test: Verticale/ })).toBeInTheDocument()
  })

  it('"Nessuno ancora" salva -1; Esc annulla e toglie la skill mai testata', async () => {
    await apri()
    fireEvent.click(screen.getByRole('checkbox', { name: /Verticale/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Nessuno ancora/ }))
    await waitFor(async () => expect((await db.impostazioni.get('livelliSkill'))?.valore).toEqual({ verticale: -1 }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Pistol/ }))
    await screen.findByRole('dialog')
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('checkbox', { name: /Pistol/ })).not.toBeChecked()
  })

  it('massimo 2 skill: le altre si disabilitano con l’avviso', async () => {
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { verticale: 0, l_sit: 0 } })
    await apri({ skill: ['verticale', 'l_sit'] })
    expect(screen.getByRole('checkbox', { name: /Pistol/ })).toBeDisabled()
    expect(screen.getAllByText('Puoi scegliere al massimo 2 skill').length).toBeGreaterThan(0)
    expect(screen.getByRole('checkbox', { name: /Verticale/ })).toBeEnabled()
  })

  it('deselezionare una skill mantiene il livello salvato', async () => {
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { verticale: 2 } })
    await apri({ skill: ['verticale'] })
    fireEvent.click(screen.getByRole('checkbox', { name: /Verticale/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Salva profilo' }))
    expect(await screen.findByText('Profilo salvato.')).toBeInTheDocument()
    expect((await db.impostazioni.get('livelliSkill'))?.valore).toEqual({ verticale: 2 })
    expect(screen.getByText(/Livello attuale/)).toBeInTheDocument()
  })

  it('"Rifai il test" riapre il test e aggiorna il livello', async () => {
    await db.impostazioni.put({ chiave: 'livelliSkill', valore: { verticale: 2 } })
    await apri({ skill: ['verticale'] })
    fireEvent.click(await screen.findByRole('button', { name: /Rifai il test: Verticale/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Nessuno ancora/ }))
    await waitFor(async () => expect((await db.impostazioni.get('livelliSkill'))?.valore).toEqual({ verticale: -1 }))
  })

  it('errore nel salvataggio del livello: messaggio e dialogo aperto', async () => {
    await apri()
    const spia = vi.spyOn(db.impostazioni, 'put').mockRejectedValueOnce(new Error('x'))
    fireEvent.click(screen.getByRole('checkbox', { name: /Verticale/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Nessuno ancora/ }))
    expect(await screen.findByText('Non sono riuscito a salvare il livello, riprova')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    spia.mockRestore()
    fireEvent.click(screen.getByRole('button', { name: /Nessuno ancora/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

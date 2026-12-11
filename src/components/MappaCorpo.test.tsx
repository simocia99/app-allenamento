// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import MappaCorpo, { REGIONI_VISTE } from './MappaCorpo'
import AnimazioneEsercizio from './AnimazioneEsercizio'
import { imgUrl } from '../lib/immagini'

afterEach(cleanup)

const regioni = (c: HTMLElement, r: string) => Array.from(c.querySelectorAll(`[data-regione="${r}"]`))

describe('MappaCorpo', () => {
  it('marca il pettorale come primario e il tricipite come secondario', () => {
    const { container } = render(<MappaCorpo primari={['chest']} secondari={['triceps']} />)
    const pett = regioni(container, 'pettorale')
    const tri = regioni(container, 'tricipite')
    expect(pett.length).toBeGreaterThan(0)
    expect(tri.length).toBeGreaterThan(0)
    pett.forEach((p) => expect(p).toHaveClass('primario'))
    tri.forEach((p) => expect(p).toHaveClass('secondario'))
    regioni(container, 'quadricipite').forEach((p) => {
      expect(p).not.toHaveClass('primario')
      expect(p).not.toHaveClass('secondario')
    })
  })

  it('il primario vince sul secondario', () => {
    const { container } = render(<MappaCorpo primari={['glutes']} secondari={['abductors']} />)
    regioni(container, 'medio_gluteo').forEach((p) => expect(p).toHaveClass('primario'))
  })

  it('disegna ogni regione anatomica almeno una volta, con vista corretta', () => {
    const { container, getByText } = render(<MappaCorpo primari={[]} secondari={[]} />)
    for (const r of Object.keys(REGIONI_VISTE)) expect(regioni(container, r).length).toBeGreaterThan(0)
    const fronte = container.querySelector('[data-vista="fronte"]')!
    const retro = container.querySelector('[data-vista="retro"]')!
    expect(fronte.querySelector('[data-regione="deltoide_ant"]')).not.toBeNull()
    expect(retro.querySelector('[data-regione="deltoide_ant"]')).toBeNull()
    expect(retro.querySelector('[data-regione="ischiocrurali"]')).not.toBeNull()
    expect(fronte.querySelector('[data-regione="ischiocrurali"]')).toBeNull()
    expect(getByText('Fronte')).toBeInTheDocument()
    expect(getByText('Retro')).toBeInTheDocument()
  })

  it('chiama onRegione al tap e con Invio', () => {
    const fn = vi.fn()
    const { container } = render(<MappaCorpo primari={[]} secondari={[]} onRegione={fn} />)
    const q = regioni(container, 'quadricipite')[0]
    expect(q).toHaveAttribute('role', 'button')
    fireEvent.click(q)
    fireEvent.keyDown(regioni(container, 'polpacci')[0], { key: 'Enter' })
    expect(fn).toHaveBeenNthCalledWith(1, 'quadricipite')
    expect(fn).toHaveBeenNthCalledWith(2, 'polpacci')
  })

  it('le copie specchiate sono nascoste agli screen reader ma restano cliccabili', () => {
    const fn = vi.fn()
    const { container } = render(<MappaCorpo primari={[]} secondari={[]} onRegione={fn} />)
    const specchi = Array.from(container.querySelectorAll('[data-specchio] [data-regione]'))
    expect(specchi.length).toBeGreaterThan(0)
    for (const p of specchi) {
      expect(p.closest('[aria-hidden="true"]')).not.toBeNull()
      expect(p).not.toHaveAttribute('role')
      expect(p).not.toHaveAttribute('tabindex')
    }
    fireEvent.click(specchi[0])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('senza onRegione le regioni non sono bottoni', () => {
    const { container } = render(<MappaCorpo primari={[]} secondari={[]} />)
    expect(regioni(container, 'quadricipite')[0]).not.toHaveAttribute('role', 'button')
  })
})

describe('AnimazioneEsercizio', () => {
  it('mostra il segnaposto se non ci sono immagini', () => {
    const { getByText } = render(<AnimazioneEsercizio immagini={[]} />)
    expect(getByText('Immagine non disponibile')).toBeInTheDocument()
  })

  it('mostra i due fotogrammi dal CDN', () => {
    const { container } = render(<AnimazioneEsercizio immagini={['A/0.jpg', 'A/1.jpg']} nome="Prova" />)
    const imgs = container.querySelectorAll('img')
    expect(imgs.length).toBe(2)
    expect(imgs[0]).toHaveAttribute('src', imgUrl('A/0.jpg'))
    expect(imgs[0]).toHaveAttribute('loading', 'lazy')
  })

  it('senza foto ma con una posa disegna il manichino', () => {
    const { getByRole, queryByText } = render(<AnimazioneEsercizio immagini={[]} posa="l_sit" nome="L-sit" />)
    expect(getByRole('img', { name: /L-sit: figura/ })).toBeInTheDocument()
    expect(queryByText('Immagine non disponibile')).toBeNull()
  })

  it('figura con movimento ridotto: due fotogrammi affiancati e una sola legenda', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} }))
    const { getAllByText, getAllByRole } = render(<AnimazioneEsercizio immagini={[]} posa="pike_push_up" nome="Pike" muscoli={{ primari: ['shoulders'], secondari: ['triceps'] }} />)
    expect(getAllByRole('img')).toHaveLength(2)
    expect(getAllByText('Muscoli principali')).toHaveLength(1)
    vi.unstubAllGlobals()
  })

  it('imgUrl punta a free-exercise-db su jsDelivr', () => {
    expect(imgUrl('X/0.jpg')).toBe('https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/X/0.jpg')
  })
})

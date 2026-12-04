import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dedupe, immaginiDelPiano, scaricaImmagini, tutteLeImmagini } from './offline'
import { imgUrl } from './immagini'

describe('helper puri', () => {
  it('dedupe elimina doppioni e vuoti', () => {
    expect(dedupe(['a', 'b', 'a', ''])).toEqual(['a', 'b'])
  })
  it('immaginiDelPiano raccoglie le immagini degli esercizi (senza doppioni, ignora id sconosciuti)', () => {
    const cat = [{ id: 'x', immagini: ['x/0.jpg', 'x/1.jpg'] }, { id: 'y', immagini: ['y/0.jpg', 'x/0.jpg'] }]
    const piano = { sedute: [{ esercizi: [{ esercizioId: 'x' }, { esercizioId: 'cardio' }] }, { esercizi: [{ esercizioId: 'y' }] }] } as never
    expect(immaginiDelPiano(piano, cat)).toEqual(['x/0.jpg', 'x/1.jpg', 'y/0.jpg'])
    expect(immaginiDelPiano(undefined, cat)).toEqual([])
  })
  it('tutteLeImmagini deduplica', () => {
    expect(tutteLeImmagini([{ immagini: ['a', 'b'] }, { immagini: ['b'] }])).toEqual(['a', 'b'])
  })
})

describe('scaricaImmagini', () => {
  let store: Map<string, Response>
  beforeEach(() => {
    store = new Map()
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async (u: string) => store.get(u),
        put: async (u: string, r: Response) => { store.set(u, r) },
      }),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('scarica, salta le già in cache e conta gli errori', async () => {
    store.set(imgUrl('a'), new Response('x'))
    const fetchMock = vi.fn(async (u: string) => (u.endsWith('bad') ? new Response('', { status: 404 }) : new Response('img')))
    vi.stubGlobal('fetch', fetchMock)
    const prog: number[] = []
    const r = await scaricaImmagini(['a', 'b', 'b', 'bad'], (f) => prog.push(f))
    expect(r).toEqual({ ok: 2, errori: 1, spazioEsaurito: false })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(store.has(imgUrl('b'))).toBe(true)
    expect(prog.at(-1)).toBe(3)
  })

  it('QuotaExceededError: interrompe tutto il download e segnala spazioEsaurito', async () => {
    let put = 0
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async () => undefined,
        put: async () => { put++; if (put >= 3) throw new DOMException('pieno', 'QuotaExceededError') },
      }),
    })
    const fetchMock = vi.fn(async () => new Response('img'))
    vi.stubGlobal('fetch', fetchMock)
    const paths = Array.from({ length: 100 }, (_, i) => `q${i}`)
    const r = await scaricaImmagini(paths, () => {})
    expect(r.spazioEsaurito).toBe(true)
    expect(r.ok).toBe(2)
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(2 + 6)
  })

  it('si ferma con abort', async () => {
    const ac = new AbortController()
    const fetchMock = vi.fn(async () => { ac.abort(); return new Response('i') })
    vi.stubGlobal('fetch', fetchMock)
    const paths = Array.from({ length: 50 }, (_, i) => `p${i}`)
    const r = await scaricaImmagini(paths, () => {}, ac.signal)
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(6)
    expect(r.ok + r.errori).toBeLessThan(50)
  })
})

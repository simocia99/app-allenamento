export const ERRORE_FORMATO = 'Formato immagine non supportato: scegli una foto JPEG o PNG'

/** Dimensioni scalate in modo che il lato lungo sia ≤ max (mai ingrandisce). */
export function dimensioniScalate(w: number, h: number, max: number): { w: number; h: number } {
  const lungo = Math.max(w, h)
  if (lungo <= max) return { w, h }
  const f = max / lungo
  return { w: Math.max(1, Math.round(w * f)), h: Math.max(1, Math.round(h * f)) }
}

async function decodifica(file: Blob): Promise<{ src: CanvasImageSource; w: number; h: number; chiudi: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const b = await createImageBitmap(file)
      return { src: b, w: b.width, h: b.height, chiudi: () => b.close() }
    } catch { /* fallback sotto */ }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error('decode')); img.src = url })
    return { src: img, w: img.naturalWidth, h: img.naturalHeight, chiudi: () => {} }
  } finally { URL.revokeObjectURL(url) }
}

export async function ridimensiona(file: Blob, max = 1280): Promise<Blob> {
  let dec
  try { dec = await decodifica(file) } catch { throw new Error(ERRORE_FORMATO) }
  try {
    const { w, h } = dimensioniScalate(dec.w, dec.h, max)
    if (w === dec.w && h === dec.h && file.type === 'image/jpeg') return file
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error(ERRORE_FORMATO)
    ctx.drawImage(dec.src, 0, 0, w, h)
    const out = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.8))
    if (!out) throw new Error(ERRORE_FORMATO)
    return out
  } finally { dec.chiudi() }
}

/** Blob → data URL (per conservare l'avatar come stringa: passa intatto nel JSON del backup). */
export function aDataUrl(b: Blob): Promise<string> {
  return new Promise((ok, ko) => {
    const r = new FileReader()
    r.onload = () => (typeof r.result === 'string' ? ok(r.result) : ko(new Error(ERRORE_FORMATO)))
    r.onerror = () => ko(new Error(ERRORE_FORMATO))
    r.readAsDataURL(b)
  })
}

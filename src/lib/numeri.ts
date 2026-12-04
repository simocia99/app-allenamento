/** Converte un numero digitato all'italiana ("80,5") o con il punto ("80.5"); vuoto o non valido → null. */
export function parseDecimale(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

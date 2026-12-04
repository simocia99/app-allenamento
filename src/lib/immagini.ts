/** Unica origine di rete consentita: immagini di free-exercise-db (pubblico dominio) via jsDelivr. */
export const BASE_IMMAGINI = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/'

export function imgUrl(path: string): string {
  return `${BASE_IMMAGINI}${path}`
}

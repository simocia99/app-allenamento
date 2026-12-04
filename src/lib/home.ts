import type { SedutaLog } from './db'
import type { Piano, SedutaTpl } from './generatore'
import { posizione } from './progressione'
import { seduteCompletate } from './sessione'

/** Saluto in base all'ora locale: 5–12 Buongiorno, 13–17 Buon pomeriggio, altrimenti Buonasera. */
export function saluto(ora: number): string {
  const h = ((Math.floor(ora) % 24) + 24) % 24
  if (h >= 5 && h < 13) return 'Buongiorno'
  if (h >= 13 && h < 18) return 'Buon pomeriggio'
  return 'Buonasera'
}

const p2 = (n: number) => String(n).padStart(2, '0')

/** Chiave 'YYYY-MM-DD' nel fuso locale (non UTC). */
export function chiaveLocale(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}

export interface GiornoSettimana { data: Date; chiave: string; sigla: string; numero: number; oggi: boolean }
const SIGLE = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

/** I 7 giorni (lunedì → domenica) della settimana che contiene `oggi`, in ora locale. */
export function settimanaCorrente(oggi: Date): GiornoSettimana[] {
  const lun = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate())
  lun.setDate(lun.getDate() - ((lun.getDay() + 6) % 7))
  const chiaveOggi = chiaveLocale(oggi)
  return SIGLE.map((sigla, i) => {
    const d = new Date(lun.getFullYear(), lun.getMonth(), lun.getDate() + i)
    const chiave = chiaveLocale(d)
    return { data: d, chiave, sigla, numero: d.getDate(), oggi: chiave === chiaveOggi }
  })
}

/** Giorni locali ('YYYY-MM-DD') con almeno una seduta completata. */
export function giorniConSeduta(sedute: SedutaLog[]): Set<string> {
  const s = new Set<string>()
  for (const l of sedute) {
    if (!l.completata) continue
    const d = new Date(l.data)
    if (!Number.isNaN(d.getTime())) s.add(chiaveLocale(d))
  }
  return s
}

/** Durata stimata di una seduta in minuti (stessa stima del generatore: serie × (recupero + 40 s) + cardio). */
export function minutiStimati(s: SedutaTpl): number {
  return Math.round(s.esercizi.reduce((a, pr) => a + (pr.serie * (pr.recuperoSec + 40)) / 60, 0) + (s.cardio?.minuti ?? 0))
}

/** Iniziali per l'avatar: "Simone Rossi" → "SR", "simone" → "S", vuoto → "". */
export function iniziali(nome?: string): string {
  const parti = (nome ?? '').trim().split(/\s+/).filter(Boolean)
  return parti.slice(0, 2).map((p) => p[0]!.toLocaleUpperCase('it')).join('')
}

/**
 * Seduta da proporre in Home, con la stessa regola di Allenamento: una seduta aperta del piano attivo
 * ha la precedenza (indice e settimana suoi), altrimenti la posizione nel mesociclo dalle sedute completate.
 * `seduta` è undefined se il piano non ha sedute (dati vecchi o corrotti).
 */
export function prossimaSeduta(piano: Piano, sedute: SedutaLog[]): { indice: number; settimana: number; inCorso: boolean; seduta?: SedutaTpl } {
  const pos = posizione(piano, seduteCompletate(sedute, piano.id))
  const aperta = sedute.filter((s) => s.pianoId === piano.id && !s.completata).sort((a, b) => b.data.localeCompare(a.data))[0]
  const indice = aperta && aperta.indiceSeduta < piano.sedute.length ? aperta.indiceSeduta : pos.indiceSeduta
  const settimana = aperta?.settimana ?? pos.settimana
  return { indice, settimana, inCorso: !!aperta, seduta: piano.sedute[indice] }
}

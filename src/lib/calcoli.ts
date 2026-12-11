import type { Attivita, Obiettivo, Profilo, SkillId } from '../types'
import { SKILL } from '../data/calisthenics'

const FATTORI: Record<Attivita, number> = { sedentario: 1.2, leggero: 1.375, moderato: 1.55, attivo: 1.725, molto_attivo: 1.9 }
const DELTA: Record<Obiettivo, number> = { massa: 0.1, dimagrimento: -0.2, ricomposizione: 0, forza: 0.05 }
const PROT: Record<Obiettivo, number> = { massa: 2.0, dimagrimento: 2.2, ricomposizione: 2.0, forza: 1.8 }

const pos = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

export function bmi(kg: number, cm: number): number {
  if (!pos(kg) || !pos(cm)) return 0
  const m = cm / 100
  return Math.round((kg / (m * m)) * 10) / 10
}

export function bmr(p: Profilo): number {
  if (!pos(p.pesoKg) || !pos(p.altezzaCm) || !pos(p.eta)) return 0
  return 10 * p.pesoKg + 6.25 * p.altezzaCm - 5 * p.eta + (p.sesso === 'M' ? 5 : -161)
}

export function tdee(p: Profilo): number {
  const b = bmr(p)
  return b > 0 ? b * (FATTORI[p.attivita] ?? 1.2) : 0
}

export function obiettivoCalorico(p: Profilo): { kcal: number; proteineG: number; nota: string } {
  const kcal = Math.round(tdee(p) * (1 + DELTA[p.obiettivo]))
  const proteineG = pos(p.pesoKg) ? Math.round(PROT[p.obiettivo] * p.pesoKg) : 0
  let nota = 'Valori ottenuti con stime: fabbisogno calorico con la formula di Mifflin-St Jeor (1990), proteine secondo la posizione ISSN 2017. Sono indicazioni di partenza da adattare in base ai risultati.'
  if (p.obiettivo === 'dimagrimento') nota += ' Per dimagrire punta anche a 8–10k passi al giorno.'
  return { kcal, proteineG, nota }
}

export function categoriaBmi(v: number): string {
  if (v <= 0) return '—'
  if (v < 18.5) return 'Sottopeso'
  if (v < 25) return 'Normopeso'
  if (v < 30) return 'Sovrappeso'
  return 'Obesità'
}

export function validaProfilo(p: Partial<Profilo>): string[] {
  const e: string[] = []
  const inRange = (n: unknown, a: number, b: number) => typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b
  if (p.sesso !== 'M' && p.sesso !== 'F') e.push('Seleziona il sesso.')
  if (!inRange(p.eta, 14, 100) || !Number.isInteger(p.eta)) e.push("L'età deve essere un numero intero tra 14 e 100.")
  if (!inRange(p.altezzaCm, 120, 230)) e.push("L'altezza deve essere tra 120 e 230 cm.")
  if (!inRange(p.pesoKg, 30, 300)) e.push('Il peso deve essere tra 30 e 300 kg.')
  if (!p.obiettivo) e.push("Seleziona l'obiettivo.")
  if (!p.esperienza) e.push("Seleziona l'esperienza.")
  if (!inRange(p.giorni, 2, 6) || !Number.isInteger(p.giorni)) e.push('I giorni di allenamento a settimana devono essere da 2 a 6.')
  if (!inRange(p.durataMin, 20, 180)) e.push('La durata della seduta deve essere tra 20 e 180 minuti.')
  if (!p.dotazione || p.dotazione.length === 0) e.push('Seleziona almeno una dotazione disponibile.')
  if (!p.attivita) e.push('Seleziona il livello di attività quotidiana.')
  if (p.skill !== undefined) {
    if (!Array.isArray(p.skill) || p.skill.some(id => !Object.hasOwn(SKILL, id as SkillId)) || new Set(p.skill).size !== p.skill.length) e.push('Le skill scelte non sono valide.')
    else if (p.skill.length > 2) e.push('Puoi scegliere al massimo 2 skill.')
  }
  return e
}

import type { Piano, Prescrizione } from './generatore'
import { isComposto } from './generatore'
import type { Esercizio } from '../types'

/**
 * Posizione nel mesociclo: avanza per sedute completate (non a calendario).
 * Mesociclo di 5 settimane, la 5ª è di scarico; poi ricomincia.
 * Dipende solo dalle sedute completate del piano attivo: dopo una rigenerazione si riparte da 0.
 */
export function posizione(piano: Piano, seduteCompletate: number): { settimana: number; indiceSeduta: number; deload: boolean } {
  const giorni = Math.max(1, piano.sedute.length)
  const n = Number.isFinite(seduteCompletate) ? Math.max(0, Math.floor(seduteCompletate)) : 0
  const settimana = (Math.floor(n / giorni) % 5) + 1
  return { settimana, indiceSeduta: n % giorni, deload: settimana === 5 }
}

/**
 * Settimane 1–3: prescrizione base. Settimana 4: un po' più vicino al cedimento (RIR −1, min 1).
 * Settimana 5 (deload): −50% serie, RIR +2 (NSCA; ACSM 2009).
 */
export function prescrizioneSettimana(pr: Prescrizione, settimana: number): Prescrizione {
  if (settimana === 5) {
    const nota = pr.ruolo === 'skill'
      ? 'Settimana di scarico: metà delle serie, tenute più corte e pulite; questa settimana niente proposta di avanzamento.'
      : 'Settimana di scarico: metà delle serie, carico più leggero, lontano dal cedimento.'
    return { ...pr, serie: Math.max(1, Math.round(pr.serie / 2)), rir: pr.rir + 2, nota: pr.nota ? `${pr.nota} ${nota}` : nota }
  }
  // il passo della skill resta a qualità costante: niente spinta verso il cedimento in 4ª settimana
  if (settimana === 4) return pr.ruolo === 'skill' ? { ...pr } : { ...pr, rir: Math.max(1, pr.rir - 1) }
  return { ...pr }
}

const arrotonda25 = (kg: number) => Math.round(kg / 2.5) * 2.5

/**
 * Doppia progressione: prima le ripetizioni fino a ripMax a RIR target su tutte le serie, poi il carico.
 * Incremento: multiarticolari +2,5 kg (bilanciere ≥100 kg: +5% arrotondato a 2,5);
 * isolamenti con manubri +1 kg; isolamenti con kettlebell solo ripetizioni (poi kettlebell successivo); isolamenti a cavi/macchine +2,5 kg (una piastra del pacco pesi).
 * Senza `esercizio` si usa la regola dei multiarticolari.
 */
export function prossimoCarico(
  storico: { kg: number; rip: number; rir: number }[],
  pr: Prescrizione,
  esercizio?: Pick<Esercizio, 'attrezzo' | 'multiarticolare' | 'pattern'>,
): { kg: number; motivo: string } {
  const serie = storico.filter((s) => Number.isFinite(s.kg) && Number.isFinite(s.rip))
  if (serie.length === 0) {
    return { kg: 0, motivo: `Scegli un carico che ti lasci ~${pr.rir} ripetizioni in riserva` }
  }
  const kg = Math.max(...serie.map((s) => s.kg))
  const tutteAlTetto = serie.every((s) => s.rip >= pr.ripMax && (s.rir ?? 0) >= pr.rir)
  if (tutteAlTetto) {
    if (kg <= 0) {
      return { kg: 0, motivo: `Hai completato ${pr.ripMax} ripetizioni su tutte le serie: passa a una variante più difficile, rallenta la discesa o aggiungi zavorra.` }
    }
    const isolamento = esercizio ? !isComposto(esercizio as Esercizio) : false
    if (isolamento && esercizio!.attrezzo === 'kettlebell') {
      // i kettlebell vanno a salti di 2–4 kg: prima si accumulano ripetizioni oltre il tetto
      const oltre = serie.every((s) => s.rip >= pr.ripMax + 2)
      return {
        kg,
        motivo: oltre
          ? `Hai superato ${pr.ripMax} di 2+ ripetizioni su tutte le serie: passa al kettlebell successivo e riparti da ${pr.ripMin} ripetizioni.`
          : `Mantieni ${kg} kg e continua ad aggiungere ripetizioni: passa al kettlebell successivo quando superi ${pr.ripMax} di 2+ ripetizioni su tutte le serie.`,
      }
    }
    if (isolamento && esercizio!.attrezzo === 'manubri') {
      const nuovo = kg + 1
      return { kg: nuovo, motivo: `Tutte le serie a ${pr.ripMax} ripetizioni con RIR ≥ ${pr.rir}: passa a ${nuovo} kg (il più piccolo salto disponibile) e riparti da ${pr.ripMin} ripetizioni.` }
    }
    if (isolamento) {
      const nuovo = kg + 2.5
      return { kg: nuovo, motivo: `Tutte le serie a ${pr.ripMax} ripetizioni con RIR ≥ ${pr.rir}: aumenta di una piastra (circa ${nuovo} kg) e riparti da ${pr.ripMin} ripetizioni.` }
    }
    const bilanciere = !esercizio || esercizio.attrezzo === 'bilanciere' || esercizio.attrezzo === 'bilanciere_ez'
    const nuovo = kg >= 100 && bilanciere ? arrotonda25(kg * 1.05) : kg + 2.5
    return { kg: nuovo, motivo: `Tutte le serie a ${pr.ripMax} ripetizioni con RIR ≥ ${pr.rir}: aumenta il carico a ${nuovo} kg.` }
  }
  if (serie.some((s) => s.rip < pr.ripMin)) {
    return { kg, motivo: `Alcune serie sotto ${pr.ripMin} ripetizioni: mantieni ${kg} kg e consolida la tecnica (se capita di nuovo, riduci del 5%).` }
  }
  return { kg, motivo: `Mantieni ${kg} kg e cerca di aggiungere ripetizioni fino a ${pr.ripMax} su tutte le serie con RIR ${pr.rir}.` }
}

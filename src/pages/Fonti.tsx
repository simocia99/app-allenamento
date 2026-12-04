import { Link } from 'react-router-dom'

const FONTI: { titolo: string; uso: string }[] = [
  { titolo: 'Prometheus – Anatomia generale e apparato locomotore (Schünke et al., ed. it. Gaudio) e riassunto personale', uso: 'Anatomia e biomeccanica: muscoli coinvolti, azioni articolari, schede biomeccaniche degli esercizi.' },
  { titolo: 'ACSM Position Stand: Progression Models in Resistance Training for Healthy Adults (2009)', uso: 'Serie, ripetizioni, carichi, recuperi e progressione nella generazione della scheda.' },
  { titolo: 'Schoenfeld, Ogborn, Krieger – dose-response del volume settimanale e ipertrofia (J Sports Sci 2017); meta-analisi sulla frequenza (Sports Med 2016)', uso: 'Volume settimanale per gruppo muscolare e frequenza di allenamento.' },
  { titolo: 'ISSN Position Stand: Protein and Exercise (2017)', uso: 'Indicazioni sulle proteine giornaliere nel Profilo.' },
  { titolo: 'Mifflin MD et al. (1990) – equazione del metabolismo basale', uso: 'Calcolo di BMR, TDEE e calorie obiettivo.' },
  { titolo: 'OMS – Linee guida sull’attività fisica (2020)', uso: 'Cardio, obiettivo di passi e attività minima settimanale; categorie del BMI.' },
  { titolo: 'NSCA – Essentials of Strength Training and Conditioning', uso: 'Riferimento per tecnica ed ordine degli esercizi, tempi di recupero.' },
  { titolo: 'free-exercise-db (yuhonas), licenza Unlicense (pubblico dominio)', uso: 'Elenco degli esercizi, istruzioni e immagini (servite tramite la CDN jsDelivr).' },
]

export default function Fonti() {
  return (
    <section className="pb-8">
      <h1 className="text-2xl font-bold text-orange-400">Fonti</h1>
      <ul className="mt-4 space-y-3">
        {FONTI.map((f) => (
          <li key={f.titolo} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <p className="font-semibold text-zinc-100">{f.titolo}</p>
            <p className="mt-1 text-sm text-zinc-300">{f.uso}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-xl border border-zinc-700 p-4 text-sm text-zinc-300">
        Le informazioni non sostituiscono il parere di un medico, fisioterapista o professionista qualificato.
      </p>
      <Link to="/impostazioni" className="mt-4 inline-flex min-h-[44px] items-center text-orange-400 underline">Impostazioni e offline</Link>
    </section>
  )
}

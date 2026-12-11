import { Link } from 'react-router-dom'
import { FONTI_CALI } from '../data/calisthenics'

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
    <section className="mx-auto max-w-[720px] pb-8">
      <h1 className="titolo-pagina">Da dove vengono le <b>indicazioni</b></h1>
      <h2 className="titolo-sezione mt-6">Scheda, anatomia e alimentazione</h2>
      <ul className="mt-3 space-y-3">
        {FONTI.map((f) => (
          <li key={f.titolo} className="card p-4">
            <p className="font-medium text-slate-900">{f.titolo}</p>
            <p className="mt-1 text-sm text-slate-600">{f.uso}</p>
          </li>
        ))}
      </ul>
      <h2 className="titolo-sezione mt-8">Calisthenics e skill</h2>
      <p className="mt-1 text-sm text-slate-600">Scale di progressione, dosaggi di tenute e ripetizioni, frequenza delle skill. I testi dell’app sono scritti con parole nostre: qui trovi solo i riferimenti.</p>
      <ul className="mt-3 space-y-3">
        {FONTI_CALI.map((f) => (
          <li key={f.titolo} className="card p-4">
            <p className="font-medium text-slate-900">
              {f.url
                ? <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline decoration-slate-400 underline-offset-2 hover:decoration-slate-900">{f.titolo}<span className="sr-only"> (si apre in una nuova scheda)</span></a>
                : f.titolo}
            </p>
            <p className="mt-0.5 text-sm text-slate-700">{f.autore}, {f.anno}</p>
            {f.nota && <p className="mt-1 text-sm text-slate-600">{f.nota}</p>}
          </li>
        ))}
      </ul>
      <p className="avviso mt-6 text-sm">
        Le informazioni non sostituiscono il parere di un medico, fisioterapista o professionista qualificato.
      </p>
      <Link to="/impostazioni" className="btn-testo mt-4 underline">Impostazioni e offline</Link>
    </section>
  )
}

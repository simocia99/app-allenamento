import { Link } from 'react-router-dom'
import Marchio from '../components/Marchio'
import { IconaPlay } from '../components/Icone'
import Sagoma from '../components/Sagoma'

const PASSI: [string, string][] = [
  ['Raccontaci di te', 'Età, obiettivo, giorni disponibili, attrezzatura ed eventuali zone da proteggere.'],
  ['Ricevi la tua scheda', 'Esercizi, serie e recuperi su misura, con un mesociclo di 5 settimane e una di scarico.'],
  ['Allenati e misura', 'Registri carichi e ripetizioni in palestra: l’app ti suggerisce quando aumentare e mostra i progressi.'],
]

function riduciMovimento(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Schermata iniziale quando non esiste ancora un profilo. */
export default function Benvenuto() {
  const mostra = () => {
    document.getElementById('come-funziona')?.scrollIntoView?.({ behavior: riduciMovimento() ? 'auto' : 'smooth', block: 'start' })
    document.getElementById('h-come')?.focus({ preventScroll: true })
  }
  return (
    // tablet: colonna centrata; ≥1024px: metà foto (a sinistra, a tutta altezza) e metà testo
    <div className="pb-8 md:mx-auto md:max-w-[640px] lg:grid lg:max-w-none lg:grid-cols-2 lg:items-center lg:gap-12 lg:pb-3">
      <section aria-labelledby="h-benvenuto"
        className="card-scura su-scuro isolate flex min-h-[calc(100svh-24px)] flex-col rounded-[36px] px-6 pb-6 pt-[max(1.75rem,env(safe-area-inset-top))] lg:sticky lg:top-3 lg:px-10 lg:pb-10">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-[#4a6380] to-[#5b738d] to-50%" />
        <Sagoma src="Standing_Calf_Raises/0.jpg" className="absolute inset-x-0 bottom-0 -z-10 h-[54%]" imgClass="object-[45%_60%] blur-[1.5px] scale-105" />
        {/* cielo acciaio in alto (testo bianco leggibile), scena fotografica in basso, base scura per il pulsante */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[55%] bg-gradient-to-b from-[#5b738d] via-[#5b738d]/0 via-35% to-notte-800/95" />
        <Marchio size={42} className="text-white" />
        <h1 id="h-benvenuto" className="mt-[12vh] text-[42px] font-extralight leading-[1.05] tracking-tight lg:max-w-[14ch] lg:text-[52px]">
          Diventa la versione più <span className="font-semibold">forte</span> di te.
        </h1>
        <p className="mt-4 max-w-[30ch] text-[15px] leading-relaxed text-white/90">
          Schede su misura, biomeccanica e progressi — tutto sul tuo telefono.
        </p>
        <button type="button" onClick={mostra}
          className="vetro-scuro mt-7 inline-flex min-h-[48px] items-center gap-2 self-start rounded-full px-5 text-[15px] font-medium transition-colors hover:bg-white/25 lg:hidden">
          Guarda come funziona <IconaPlay size={16} />
        </button>

        <Link to="/profilo"
          className="mt-auto flex h-[60px] w-full items-center justify-center rounded-full bg-white/95 text-[17px] font-medium text-slate-900 shadow-galleggia transition-colors hover:bg-white">
          Inizia
        </Link>
      </section>

      <section id="come-funziona" aria-labelledby="h-come" className="scroll-mt-4 px-1 pt-8 lg:px-2 lg:py-10">
        <h2 id="h-come" tabIndex={-1} className="text-[28px] font-light leading-tight tracking-tight text-slate-900 lg:text-[34px]">
          Come <span className="font-semibold">funziona</span>
        </h2>
        <ol className="mt-4 space-y-3">
          {PASSI.map(([t, d], i) => (
            <li key={t} className="card flex gap-4 p-4">
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-notte-800 text-base font-medium text-white">{i + 1}</span>
              <span>
                <span className="block font-medium text-slate-900">{t}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-slate-600">{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-slate-600">
          Le indicazioni seguono linee guida pubblicate (ACSM, NSCA, OMS). <Link to="/fonti" className="btn-testo text-sm">Vedi le fonti</Link>
        </p>
        <Link to="/profilo" className="btn-primario mt-5 w-full">Crea il tuo profilo</Link>
      </section>
    </div>
  )
}

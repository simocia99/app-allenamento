import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, type ComponentType } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './lib/db'
import Inizio from './pages/Inizio'
import Marchio from './components/Marchio'
import { IconaCalendario, IconaCasa, IconaCerca, IconaGrafico, IconaIngranaggio, IconaManubrio, IconaPersona } from './components/Icone'
import { QUERY_DESKTOP, useMediaQuery } from './lib/schermo'

// Pagine caricate solo quando servono (chunk separati, tutti in precache nel service worker per l'offline).
// La Home (Inizio) resta nel chunk principale: è la prima schermata.
const Catalogo = lazy(() => import('./pages/Catalogo'))
const Esercizio = lazy(() => import('./pages/Esercizio'))
const Skill = lazy(() => import('./pages/Skill'))
const Scheda = lazy(() => import('./pages/Scheda'))
const Allenamento = lazy(() => import('./pages/Allenamento'))
const Profilo = lazy(() => import('./pages/Profilo'))
const Impostazioni = lazy(() => import('./pages/Impostazioni'))
const Fonti = lazy(() => import('./pages/Fonti'))
const GuidaWatch = lazy(() => import('./pages/GuidaWatch'))
// Progressi porta con sé recharts: caricato solo quando serve.
const Progressi = lazy(() => import('./pages/Progressi'))
// Solo in sviluppo: galleria delle pose del manichino (/#/dev/pose). In produzione il ramo viene eliminato.
const GalleriaPose = import.meta.env.DEV ? lazy(() => import('./pages/dev/GalleriaPose')) : null

interface Tab { to: string; label: string; Icona: ComponentType<{ size?: number }>; attivo: (p: string) => boolean }
const tabs: Tab[] = [
  { to: '/', label: 'Home', Icona: IconaCasa, attivo: (p) => p === '/' || p.startsWith('/scheda') },
  { to: '/esercizi', label: 'Esercizi', Icona: IconaCerca, attivo: (p) => p.startsWith('/esercizi') || p.startsWith('/esercizio/') || p.startsWith('/skill/') },
  { to: '/progressi', label: 'Progressi', Icona: IconaGrafico, attivo: (p) => p.startsWith('/progressi') },
  { to: '/allenamento', label: 'Allenamento', Icona: IconaManubrio, attivo: (p) => p.startsWith('/allenamento') },
  { to: '/profilo', label: 'Profilo', Icona: IconaPersona, attivo: (p) => ['/profilo', '/impostazioni', '/fonti', '/guida-watch'].some((x) => p.startsWith(x)) },
]

export function BarraNavigazione() {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Navigazione principale" className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4"
      style={{ paddingBottom: 'max(0.9rem, env(safe-area-inset-bottom))' }}>
      <ul className="vetro-forte pointer-events-auto flex items-center gap-1.5 rounded-full p-1.5 shadow-galleggia">
        {tabs.map(({ to, label, Icona, attivo }) => {
          const on = attivo(pathname)
          return (
            <li key={to}>
              <Link to={to} aria-label={label} aria-current={on ? 'page' : undefined}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${on ? 'bg-notte-800 text-white shadow-[0_6px_14px_-6px_rgba(31,42,55,0.8)]' : 'bg-white/70 text-slate-800 hover:bg-white active:bg-white'}`}>
                <Icona size={21} />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

// Barra laterale (desktop): le stesse 5 destinazioni, più Scheda e Impostazioni con voce propria.
const laterali: Tab[] = [
  { ...tabs[0], attivo: (p) => p === '/' },
  ...tabs.slice(1, 4),
  { ...tabs[4], attivo: (p) => ['/profilo', '/fonti', '/guida-watch'].some((x) => p.startsWith(x)) },
]
const secondarie: Tab[] = [
  { to: '/scheda', label: 'Scheda', Icona: IconaCalendario, attivo: (p) => p.startsWith('/scheda') },
  { to: '/impostazioni', label: 'Impostazioni', Icona: IconaIngranaggio, attivo: (p) => p.startsWith('/impostazioni') },
]

function VoceLaterale({ to, label, Icona, on }: { to: string; label: string; Icona: Tab['Icona']; on: boolean }) {
  return (
    <li>
      <Link to={to} aria-current={on ? 'page' : undefined}
        className={`group flex min-h-[48px] items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4 text-[15px] font-medium transition-colors ${on ? 'bg-notte-800 text-white shadow-[0_6px_14px_-6px_rgba(31,42,55,0.8)]' : 'text-slate-800 hover:bg-white/80'}`}>
        <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? 'bg-white/15' : 'bg-white/70 group-hover:bg-white'}`}>
          <Icona size={19} />
        </span>
        {label}
      </Link>
    </li>
  )
}

export function BarraLaterale() {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Navigazione principale" className="vetro-forte fixed bottom-4 left-4 top-4 z-20 flex w-[232px] flex-col overflow-y-auto rounded-[32px] p-3 shadow-galleggia">
      {/* marchio: solo identità visiva (la Home è la prima voce, niente link doppione con lo stesso nome dell'app) */}
      <div className="flex min-h-[48px] items-center gap-2.5 px-2.5 py-2 text-slate-900" aria-hidden="true">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-notte-800 text-white"><Marchio size={26} /></span>
        <span className="text-[17px] font-semibold tracking-tight">Allenamento</span>
      </div>
      <ul className="mt-5 space-y-1">
        {laterali.map(({ to, label, Icona, attivo }) => <VoceLaterale key={to} to={to} label={label} Icona={Icona} on={attivo(pathname)} />)}
      </ul>
      <p className="mb-1 mt-6 px-3 text-xs font-medium uppercase tracking-wider text-slate-500">Altro</p>
      <ul className="space-y-1">
        {secondarie.map(({ to, label, Icona, attivo }) => <VoceLaterale key={to} to={to} label={label} Icona={Icona} on={attivo(pathname)} />)}
      </ul>
    </nav>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)
  // il benvenuto è a tutto schermo: su "/" niente barra finché il profilo è in caricamento (null) o assente (undefined)
  const benvenuto = pathname === '/' && !profilo
  // ≥1024px: barra laterale; sotto, barra rotonda in basso (telefono e finestre strette)
  const desktop = useMediaQuery(QUERY_DESKTOP)
  return (
    <div className={`min-h-screen text-slate-900 ${!benvenuto && desktop ? 'pl-[248px]' : ''}`}>
      <main className={`mx-auto max-w-2xl md:max-w-[960px] ${benvenuto ? 'px-3 pt-3 lg:max-w-[1280px]' : 'lg:max-w-[1200px] px-5 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))] md:px-8 lg:px-10 lg:pb-14 lg:pt-8'}`}>
        <Suspense fallback={<p className="text-slate-600">Caricamento…</p>}>
        <Routes>
          <Route path="/" element={<Inizio />} />
          <Route path="/esercizi" element={<Catalogo />} />
          <Route path="/esercizio/:id" element={<Esercizio />} />
          <Route path="/skill/:id" element={<Skill />} />
          <Route path="/scheda" element={<Scheda />} />
          <Route path="/allenamento" element={<Allenamento />} />
          <Route path="/progressi" element={<Progressi />} />
          <Route path="/profilo" element={<Profilo />} />
          <Route path="/impostazioni" element={<Impostazioni />} />
          <Route path="/fonti" element={<Fonti />} />
          <Route path="/guida-watch" element={<GuidaWatch />} />
          {GalleriaPose && <Route path="/dev/pose" element={<GalleriaPose />} />}
        </Routes>
        </Suspense>
      </main>
      {!benvenuto && (desktop ? <BarraLaterale /> : <BarraNavigazione />)}
    </div>
  )
}

import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, type ComponentType } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './lib/db'
import Inizio from './pages/Inizio'
import Catalogo from './pages/Catalogo'
import Esercizio from './pages/Esercizio'
import Scheda from './pages/Scheda'
import Allenamento from './pages/Allenamento'
import Profilo from './pages/Profilo'
import Impostazioni from './pages/Impostazioni'
import Fonti from './pages/Fonti'
import GuidaWatch from './pages/GuidaWatch'
import { IconaCasa, IconaCerca, IconaGrafico, IconaManubrio, IconaPersona } from './components/Icone'

// Progressi porta con sé recharts: caricato solo quando serve.
const Progressi = lazy(() => import('./pages/Progressi'))

interface Tab { to: string; label: string; Icona: ComponentType<{ size?: number }>; attivo: (p: string) => boolean }
const tabs: Tab[] = [
  { to: '/', label: 'Home', Icona: IconaCasa, attivo: (p) => p === '/' || p.startsWith('/scheda') },
  { to: '/esercizi', label: 'Esercizi', Icona: IconaCerca, attivo: (p) => p.startsWith('/esercizi') || p.startsWith('/esercizio/') },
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
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${on ? 'bg-notte-800 text-white shadow-[0_6px_14px_-6px_rgba(31,42,55,0.8)]' : 'bg-white/70 text-slate-800 active:bg-white'}`}>
                <Icona size={21} />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)
  // il benvenuto è a tutto schermo: su "/" niente barra finché il profilo è in caricamento (null) o assente (undefined)
  const benvenuto = pathname === '/' && !profilo
  return (
    <div className="min-h-screen text-slate-900">
      <main className={`mx-auto max-w-2xl ${benvenuto ? 'px-3 pt-3' : 'px-5 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))]'}`}>
        <Suspense fallback={<p className="text-slate-600">Caricamento…</p>}>
        <Routes>
          <Route path="/" element={<Inizio />} />
          <Route path="/esercizi" element={<Catalogo />} />
          <Route path="/esercizio/:id" element={<Esercizio />} />
          <Route path="/scheda" element={<Scheda />} />
          <Route path="/allenamento" element={<Allenamento />} />
          <Route path="/progressi" element={<Progressi />} />
          <Route path="/profilo" element={<Profilo />} />
          <Route path="/impostazioni" element={<Impostazioni />} />
          <Route path="/fonti" element={<Fonti />} />
          <Route path="/guida-watch" element={<GuidaWatch />} />
        </Routes>
        </Suspense>
      </main>
      {!benvenuto && <BarraNavigazione />}
    </div>
  )
}

import { NavLink, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Catalogo from './pages/Catalogo'
import Esercizio from './pages/Esercizio'
import Scheda from './pages/Scheda'
import Allenamento from './pages/Allenamento'
import Profilo from './pages/Profilo'
import Impostazioni from './pages/Impostazioni'
import Fonti from './pages/Fonti'

// Progressi porta con sé recharts: caricato solo quando serve.
const Progressi = lazy(() => import('./pages/Progressi'))

const tabs = [
  { to: '/', label: 'Esercizi', end: true },
  { to: '/scheda', label: 'Scheda', end: false },
  { to: '/allenamento', label: 'Allenamento', end: false },
  { to: '/progressi', label: 'Progressi', end: false },
  { to: '/profilo', label: 'Profilo', end: false },
]

export default function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <main className="mx-auto max-w-2xl px-4 pt-6 pb-28">
        <Suspense fallback={<p className="text-zinc-400">Caricamento…</p>}>
        <Routes>
          <Route path="/" element={<Catalogo />} />
          <Route path="/esercizio/:id" element={<Esercizio />} />
          <Route path="/scheda" element={<Scheda />} />
          <Route path="/allenamento" element={<Allenamento />} />
          <Route path="/progressi" element={<Progressi />} />
          <Route path="/profilo" element={<Profilo />} />
          <Route path="/impostazioni" element={<Impostazioni />} />
          <Route path="/fonti" element={<Fonti />} />
        </Routes>
        </Suspense>
      </main>
      <nav
        aria-label="Navigazione principale"
        className="fixed inset-x-0 bottom-0 border-t border-zinc-800 bg-zinc-900/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto flex max-w-2xl">
          {tabs.map((t) => (
            <li key={t.to} className="flex-1">
              <NavLink
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-center px-1 py-3 text-xs font-medium ${
                    isActive ? 'text-orange-400' : 'text-zinc-400'
                  }`
                }
              >
                {t.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

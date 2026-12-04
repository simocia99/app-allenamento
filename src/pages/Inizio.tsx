import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import Benvenuto from './Benvenuto'
import Home from './Home'

/** Rotta "/": benvenuto finché non c'è un profilo, poi la Home. */
export default function Inizio() {
  const profilo = useLiveQuery(() => db.profilo.get('me'), [], null)
  if (profilo === null) return <p className="text-slate-600">Caricamento…</p>
  return profilo ? <Home profilo={profilo} /> : <Benvenuto />
}

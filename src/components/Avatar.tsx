import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { iniziali } from '../lib/home'
import { IconaPersona } from './Icone'

/** Foto profilo (data URL in impostazioni 'avatar') oppure iniziali del nome. Decorativa: il contesto dà l'etichetta. */
export default function Avatar({ nome, size = 44, className = '' }: { nome?: string; size?: number; className?: string }) {
  const foto = useLiveQuery(async () => {
    const v = (await db.impostazioni.get('avatar'))?.valore
    return typeof v === 'string' && v.startsWith('data:image/') ? v : ''
  }, [], '')
  const sigla = iniziali(nome)
  return (
    <span aria-hidden="true" style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-acciaio-400 to-acciaio-700 text-white ring-2 ring-white/80 ${className}`}>
      {foto
        ? <img src={foto} alt="" className="h-full w-full object-cover" />
        : sigla ? <span className="font-medium" style={{ fontSize: size * 0.38 }}>{sigla}</span> : <IconaPersona size={size * 0.5} />}
    </span>
  )
}

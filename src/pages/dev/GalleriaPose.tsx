import { useSearchParams } from 'react-router-dom'
import Manichino from '../../components/Manichino'
import { POSE } from '../../data/pose'
import { DESCRIZIONE_POSE, ESERCIZI_CALI } from '../../data/calisthenics'

/**
 * Solo in sviluppo (`import.meta.env.DEV`): galleria di tutte le pose del manichino su /#/dev/pose.
 * ?posa=<id> mostra una posa grande; &t=<n> blocca un fotogramma.
 */
// la barra di navigazione in basso coprirebbe le figure negli screenshot
const NASCONDI_BARRA = 'nav[aria-label="Navigazione principale"]{display:none}'

export default function GalleriaPose() {
  const [sp] = useSearchParams()
  const sola = sp.get('posa')
  // numero non valido (NaN) → animazione, come senza parametro
  const tNum = Number(sp.get('t'))
  const t = sp.get('t') !== null && Number.isFinite(tNum) ? String(tNum) : null
  // ?min=1: solo le pose con più fotogrammi; ?ids=a,b: solo quelle pose; ?t=<n>: fotogramma fisso
  const muscoli = (id: string) => {
    const e = ESERCIZI_CALI.find((x) => x.posa === id)
    return e ? { primari: e.primari, secondari: e.secondari } : undefined
  }
  if (sola) {
    return (
      <section>
        <style>{NASCONDI_BARRA}</style>
        <h1 className="titolo-pagina">{sola}</h1>
        <p className="mt-1 text-sm text-slate-600">{DESCRIZIONE_POSE[sola]}</p>
        <div className="mt-4 aspect-[3/2] w-full max-w-[720px] overflow-hidden rounded-[28px] bg-gradient-to-b from-white to-acciaio-100 shadow-vetro">
          <Manichino posa={sola} titolo={sola} muscoli={muscoli(sola)} animato={t === null} fotogramma={t === null ? undefined : Number(t)} className="h-full w-full" />
        </div>
      </section>
    )
  }
  return (
    <section>
      <style>{NASCONDI_BARRA}</style>
      <h1 className="titolo-pagina">Pose ({Object.keys(POSE).length})</h1>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Object.keys(POSE).filter((id) => POSE[id].fotogrammi.length > Number(sp.get('min') ?? 0) && (!sp.get('ids') || sp.get('ids')!.split(',').includes(id))).map((id) => (
          <li key={id} className="card !p-2">
            <div className="aspect-[3/2] overflow-hidden rounded-2xl bg-gradient-to-b from-white to-acciaio-100">
              <Manichino posa={id} titolo={id} muscoli={muscoli(id)} legenda={false} fotogramma={t === null ? undefined : Number(t)} animato={t === null} className="h-full w-full" />
            </div>
            <a href={`#/dev/pose?posa=${id}`} className="mt-1 block text-xs font-medium text-slate-800">{id} · {POSE[id].fotogrammi.length}</a>
          </li>
        ))}
      </ul>
    </section>
  )
}

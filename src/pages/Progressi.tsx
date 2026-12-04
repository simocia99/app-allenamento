import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { db, type FotoProgresso, type SedutaLog } from '../lib/db'
import { perId } from '../data/esercizi'
import { andamentoE1rm, eserciziRegistrati, GRUPPI, parseData, serieSettimanaliPerGruppo } from '../lib/statistiche'
import { ridimensiona } from '../lib/foto'
import { esportaBackup, importaBackup, infoBackup, nomeFileBackup } from '../lib/backup'
import { parseDecimale } from '../lib/numeri'

const primario = 'min-h-[48px] rounded-lg bg-orange-400 px-4 text-base font-semibold text-zinc-950 disabled:opacity-50'
const secondario = 'min-h-[48px] rounded-lg border border-zinc-600 bg-zinc-900 px-4 text-base font-medium text-zinc-100 disabled:opacity-50'
const campo = 'min-h-[48px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-lg text-zinc-100 focus:border-orange-400 focus:outline-none'
const card = 'mt-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4'
const vuoto = 'mt-3 text-zinc-400'

const VISTE: ['fronte' | 'lato' | 'retro', string][] = [['fronte', 'Fronte'], ['lato', 'Lato'], ['retro', 'Retro']]

function oggi(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function fmt(iso: string): string {
  const d = parseData(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}
const breve = (iso: string) => fmt(iso).slice(0, 5)

function Grafico({ dati, chiave, unita, etichetta }: { dati: object[]; chiave: string; unita: string; etichetta: string }) {
  return (
    <div className="mt-3 h-56 w-full" role="img" aria-label={`Grafico ${etichetta}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dati} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#3f3f46" strokeDasharray="3 3" />
          <XAxis dataKey="data" tickFormatter={breve} stroke="#a1a1aa" tick={{ fill: '#a1a1aa', fontSize: 12 }} minTickGap={24} />
          <YAxis stroke="#a1a1aa" tick={{ fill: '#a1a1aa', fontSize: 12 }} domain={['auto', 'auto']} width={48} />
          <Tooltip labelFormatter={(l) => fmt(String(l))} formatter={(v) => [`${v} ${unita}`, etichetta]} contentStyle={{ background: '#18181b', border: '1px solid #52525b', color: '#f4f4f5' }} />
          <Line type="monotone" dataKey={chiave} stroke="#fb923c" strokeWidth={3} dot={{ r: 4, fill: '#fb923c' }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function Peso() {
  const pesate = useLiveQuery(() => db.pesate.orderBy('data').toArray(), [])
  const [kg, setKg] = useState('')
  const [err, setErr] = useState('')
  async function aggiungi() {
    const v = parseDecimale(kg)
    if (v === null || !(v >= 20 && v <= 400)) { setErr('Inserisci un peso valido (20–400 kg)'); return }
    setErr('')
    await db.pesate.add({ id: crypto.randomUUID(), data: new Date().toISOString(), kg: v })
    setKg('')
  }
  return (
    <section aria-labelledby="h-peso">
      <h2 id="h-peso" className="mt-8 text-xl font-bold text-orange-400">Peso corporeo</h2>
      {!pesate || pesate.length === 0
        ? <p className={vuoto}>Nessuna pesata registrata. Aggiungi la prima qui sotto.</p>
        : <Grafico dati={pesate} chiave="kg" unita="kg" etichetta="Peso" />}
      <div className="mt-3 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Peso in kg</span>
          <input inputMode="decimal" placeholder="Peso (kg)" value={kg} onChange={e => setKg(e.target.value)} className={`${campo} w-full`} />
        </label>
        <button type="button" onClick={aggiungi} className={primario}>Aggiungi pesata</button>
      </div>
      {err && <p role="alert" className="mt-2 text-red-300">{err}</p>}
    </section>
  )
}

function Forza({ sedute }: { sedute: SedutaLog[] }) {
  const ids = useMemo(() => eserciziRegistrati(sedute), [sedute])
  const [sel, setSel] = useState('')
  const corrente = sel && ids.includes(sel) ? sel : ids[0] ?? ''
  const dati = useMemo(() => (corrente ? andamentoE1rm(sedute, corrente) : []), [sedute, corrente])
  return (
    <section aria-labelledby="h-forza">
      <h2 id="h-forza" className="mt-8 text-xl font-bold text-orange-400">Forza (1RM stimato)</h2>
      {ids.length === 0 ? <p className={vuoto}>Completa qualche allenamento per vedere l’andamento della forza.</p> : (
        <>
          <label className="mt-3 block text-sm font-medium text-zinc-300">Esercizio
            <select value={corrente} onChange={e => setSel(e.target.value)} className={`${campo} mt-1 w-full`}>
              {ids.map(id => <option key={id} value={id}>{perId.get(id)?.nome ?? id}</option>)}
            </select>
          </label>
          {dati.length === 0 ? <p className={vuoto}>Nessuna serie completata per questo esercizio.</p> : <Grafico dati={dati} chiave="e1rm" unita="kg" etichetta="1RM stimato" />}
        </>
      )}
    </section>
  )
}

function Volume({ sedute }: { sedute: SedutaLog[] }) {
  const per = useMemo(() => serieSettimanaliPerGruppo(sedute, perId), [sedute])
  const righe = GRUPPI.filter(g => per[g] > 0).sort((a, b) => per[b] - per[a])
  const max = Math.max(1, ...righe.map(g => per[g]))
  return (
    <section aria-labelledby="h-vol">
      <h2 id="h-vol" className="mt-8 text-xl font-bold text-orange-400">Volume settimanale</h2>
      {righe.length === 0 ? <p className={vuoto}>Nessuna serie completata questa settimana.</p> : (
        <>
          <ul className={card}>
            {righe.map(g => (
              <li key={g} className="mb-2 last:mb-0">
                <div className="flex justify-between text-zinc-100"><span className="capitalize">{g}</span><span className="font-semibold">{per[g]} serie</span></div>
                <div className="mt-1 h-3 rounded bg-zinc-800"><div className="h-3 rounded bg-orange-400" style={{ width: `${(per[g] / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-zinc-400">Riferimento indicativo: indicativamente 8–20 serie a settimana per i gruppi principali, in base a livello e obiettivo.</p>
        </>
      )}
    </section>
  )
}

function Storico({ sedute }: { sedute: SedutaLog[] }) {
  const piani = useLiveQuery(() => db.piani.toArray(), [])
  const fatte = useMemo(() => sedute.filter(s => s.completata).sort((a, b) => b.data.localeCompare(a.data)), [sedute])
  const [aperta, setAperta] = useState<string | null>(null)
  return (
    <section aria-labelledby="h-storico">
      <h2 id="h-storico" className="mt-8 text-xl font-bold text-orange-400">Storico sedute</h2>
      {fatte.length === 0 ? <p className={vuoto}>Nessuna seduta completata finora.</p> : (
        <ul className="mt-3 space-y-2">
          {fatte.map(s => {
            const nome = piani?.find(p => p.id === s.pianoId)?.sedute[s.indiceSeduta]?.nome
            const open = aperta === s.id
            const gruppi = new Map<string, typeof s.serie>()
            for (const x of s.serie) gruppi.set(x.esercizioId, [...(gruppi.get(x.esercizioId) ?? []), x])
            return (
              <li key={s.id} className="rounded-xl border border-zinc-800 bg-zinc-900">
                <button type="button" aria-expanded={open} onClick={() => setAperta(open ? null : s.id)} className="flex min-h-[56px] w-full items-center justify-between px-4 text-left">
                  <span><span className="block font-semibold text-zinc-100">{fmt(s.data)}{nome ? ` · ${nome}` : ''}</span><span className="text-sm text-zinc-400">{s.serie.length} serie</span></span>
                  <span aria-hidden className="text-orange-400">{open ? '▲' : '▼'}</span>
                </button>
                {open && (
                  <div className="border-t border-zinc-800 px-4 py-3">
                    {[...gruppi].map(([id, serie]) => (
                      <div key={id} className="mb-2 last:mb-0">
                        <p className="font-medium text-zinc-100">{perId.get(id)?.nome ?? id}</p>
                        <p className="text-sm text-zinc-300">{serie.map(x => `${x.kg} kg × ${x.rip}`).join(' · ')}</p>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function useUrls(foto: FotoProgresso[]): Map<string, string> {
  const [urls, setUrls] = useState<Map<string, string>>(new Map())
  useEffect(() => {
    const m = new Map(foto.map(f => [f.id, URL.createObjectURL(f.blob)]))
    setUrls(m)
    return () => { m.forEach(u => URL.revokeObjectURL(u)) }
  }, [foto])
  return urls
}

function Foto() {
  const tutte = useLiveQuery(() => db.foto.orderBy('data').reverse().toArray(), [])
  const foto = useMemo(() => tutte ?? [], [tutte])
  const urls = useUrls(foto)
  const [vista, setVista] = useState<FotoProgresso['vista']>('fronte')
  const [data, setData] = useState(oggi())
  const [err, setErr] = useState('')
  const [occupato, setOccupato] = useState(false)
  const [daEliminare, setDaEliminare] = useState<FotoProgresso | null>(null)
  const [confronta, setConfronta] = useState(false)
  const [vc, setVc] = useState<FotoProgresso['vista']>('fronte')
  const [da, setDa] = useState('')
  const [a, setA] = useState('')

  async function aggiungi(file: File | undefined) {
    if (!file) return
    setErr(''); setOccupato(true)
    try {
      const blob = await ridimensiona(file)
      await db.foto.add({ id: crypto.randomUUID(), data, vista, blob })
    } catch (e) { setErr(e instanceof Error ? e.message : 'Impossibile salvare la foto') }
    finally { setOccupato(false) }
  }

  const perData = useMemo(() => {
    const m = new Map<string, FotoProgresso[]>()
    for (const f of foto) m.set(f.data, [...(m.get(f.data) ?? []), f])
    return [...m]
  }, [foto])
  const dateVista = [...new Set(foto.filter(f => f.vista === vc).map(f => f.data))]
  const dA = da && dateVista.includes(da) ? da : dateVista[dateVista.length - 1] ?? ''
  const dB = a && dateVista.includes(a) ? a : dateVista[0] ?? ''
  const fA = foto.find(f => f.vista === vc && f.data === dA)
  const fB = foto.find(f => f.vista === vc && f.data === dB)

  return (
    <section aria-labelledby="h-foto">
      <h2 id="h-foto" className="mt-8 text-xl font-bold text-orange-400">Foto progressi</h2>
      <div className={card}>
        <div role="radiogroup" aria-label="Vista" className="flex gap-2">
          {VISTE.map(([v, t]) => (
            <button key={v} type="button" role="radio" aria-checked={vista === v} onClick={() => setVista(v)}
              className={`min-h-[48px] flex-1 rounded-lg border text-base font-medium ${vista === v ? 'border-orange-400 bg-orange-400 text-zinc-950' : 'border-zinc-700 bg-zinc-900 text-zinc-200'}`}>{t}</button>
          ))}
        </div>
        <label className="mt-3 block text-sm font-medium text-zinc-300">Data
          <input type="date" value={data} onChange={e => setData(e.target.value)} className={`${campo} mt-1 w-full`} />
        </label>
        <label className={`${primario} mt-3 flex cursor-pointer items-center justify-center ${occupato ? 'opacity-50' : ''}`}>
          {occupato ? 'Salvataggio…' : 'Aggiungi foto'}
          <input type="file" accept="image/*" className="sr-only" disabled={occupato || !data}
            onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void aggiungi(f) }} />
        </label>
        {err && <p role="alert" className="mt-2 text-red-300">{err}</p>}
      </div>

      {foto.length === 0 ? <p className={vuoto}>Nessuna foto ancora. Aggiungine una per seguire i cambiamenti nel tempo.</p> : (
        <>
          <button type="button" onClick={() => setConfronta(c => !c)} aria-expanded={confronta} className={`${secondario} mt-3 w-full`}>{confronta ? 'Chiudi confronto' : 'Confronta'}</button>
          {confronta && (
            <div className={card}>
              <div role="radiogroup" aria-label="Vista confronto" className="flex gap-2">
                {VISTE.map(([v, t]) => (
                  <button key={v} type="button" role="radio" aria-checked={vc === v} onClick={() => setVc(v)}
                    className={`min-h-[48px] flex-1 rounded-lg border text-base font-medium ${vc === v ? 'border-orange-400 bg-orange-400 text-zinc-950' : 'border-zinc-700 bg-zinc-900 text-zinc-200'}`}>{t}</button>
                ))}
              </div>
              {dateVista.length < 2 ? <p className={vuoto}>Servono almeno due foto di “{VISTE.find(x => x[0] === vc)?.[1]}” in date diverse.</p> : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <label className="text-sm text-zinc-300">Prima
                      <select value={dA} onChange={e => setDa(e.target.value)} className={`${campo} mt-1 w-full`}>{dateVista.slice().reverse().map(d => <option key={d} value={d}>{fmt(d)}</option>)}</select>
                    </label>
                    <label className="text-sm text-zinc-300">Dopo
                      <select value={dB} onChange={e => setA(e.target.value)} className={`${campo} mt-1 w-full`}>{dateVista.map(d => <option key={d} value={d}>{fmt(d)}</option>)}</select>
                    </label>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {[fA, fB].map((f, i) => f && urls.get(f.id)
                      ? <figure key={i}><img src={urls.get(f.id)} alt={`${vc} del ${fmt(f.data)}`} className="w-full rounded-lg" /><figcaption className="mt-1 text-center text-sm text-zinc-300">{fmt(f.data)}</figcaption></figure>
                      : <div key={i} className="aspect-[3/4] rounded-lg bg-zinc-800" />)}
                  </div>
                </>
              )}
            </div>
          )}
          {perData.map(([d, fs]) => (
            <div key={d} className="mt-4">
              <h3 className="font-semibold text-zinc-100">{fmt(d)}</h3>
              <ul className="mt-2 grid grid-cols-3 gap-2">
                {fs.map(f => (
                  <li key={f.id} className="relative">
                    {urls.get(f.id) && <img src={urls.get(f.id)} alt={`${f.vista} del ${fmt(f.data)}`} className="aspect-[3/4] w-full rounded-lg object-cover" />}
                    <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-xs text-zinc-100">{f.vista}</span>
                    <button type="button" aria-label={`Elimina foto ${f.vista} del ${fmt(f.data)}`} onClick={() => setDaEliminare(f)}
                      className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-lg text-zinc-100">✕</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
      {daEliminare && (
        <Conferma etichetta="Conferma eliminazione foto" testo={`Eliminare la foto ${daEliminare.vista} del ${fmt(daEliminare.data)}? L’operazione non si può annullare.`} azione="Elimina"
          onNo={() => setDaEliminare(null)} onSi={async () => { await db.foto.delete(daEliminare.id); setDaEliminare(null) }} />
      )}
    </section>
  )
}

function Conferma({ etichetta, testo, azione, onNo, onSi }: { etichetta: string; testo: string; azione: string; onNo: () => void; onSi: () => void }) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label={etichetta} className="fixed inset-0 z-30 flex items-end bg-black/70 p-4 sm:items-center">
      <div className="mx-auto w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 p-4">
        <p className="text-lg text-zinc-100">{testo}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onNo} className={`${secondario} flex-1`}>Annulla</button>
          <button type="button" onClick={onSi} className={`${primario} flex-1`}>{azione}</button>
        </div>
      </div>
    </div>
  )
}

const GIORNI_PROMEMORIA = 14

function Backup() {
  const letto = useLiveQuery(async () => ({ v: (await db.impostazioni.get('ultimoBackup'))?.valore as string | undefined }), [])
  const ultimo = letto?.v
  const [msg, setMsg] = useState<{ ok: boolean; testo: string } | null>(null)
  const [occupato, setOccupato] = useState(false)
  const [file, setFile] = useState<{ f: File; conFoto: boolean } | null>(null)
  const [pronto, setPronto] = useState<{ file: File; conFoto: boolean } | null>(null)

  const giorni = ultimo ? Math.floor((Date.now() - new Date(ultimo).getTime()) / 86400000) : null
  const promemoria = letto !== undefined && (giorni === null || giorni > GIORNI_PROMEMORIA)

  /** Passo 1: crea lo zip e lo tiene pronto (così il passo 2 può chiamare share() subito, dentro il tap). */
  async function prepara(conFoto: boolean) {
    setOccupato(true); setMsg(null); setPronto(null)
    try {
      const blob = await esportaBackup(conFoto)
      const nome = nomeFileBackup(new Date())
      setPronto({ file: new File([blob], nome, { type: 'application/zip' }), conFoto })
    } catch { setMsg({ ok: false, testo: 'Esportazione non riuscita' }) }
    finally { setOccupato(false) }
  }

  async function registra(nome: string) {
    await db.impostazioni.put({ chiave: 'ultimoBackup', valore: new Date().toISOString() })
    setPronto(null)
    setMsg({ ok: true, testo: `Backup salvato: ${nome}` })
  }

  function scarica(f: File) {
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url; a.download = f.name
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  /** Passo 2: nessun await prima di share(), altrimenti Safari perde il gesto dell'utente. */
  function condividi() {
    if (!pronto) return
    const f = pronto.file
    const standalone = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches
    setMsg(null)
    if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: f.name }).then(
        () => { void registra(f.name) },
        (e: unknown) => {
          if (e instanceof DOMException && e.name === 'AbortError') { setMsg({ ok: false, testo: 'Backup non salvato: condivisione annullata.' }); return }
          if (!standalone) { scarica(f); void registra(f.name) }
          else setMsg({ ok: false, testo: 'Condivisione non riuscita: riprova.' })
        },
      )
      return
    }
    if (standalone) { setMsg({ ok: false, testo: 'Apri l’app in Safari per scaricare il backup' }); return }
    scarica(f)
    void registra(f.name)
  }

  async function scegli(f: File) {
    setMsg(null)
    const info = await infoBackup(f)
    if (!info) { setMsg({ ok: false, testo: 'File non valido' }); return }
    setFile({ f, conFoto: info.conFoto })
  }

  async function importa() {
    if (!file) return
    const { f } = file
    setFile(null); setOccupato(true); setMsg(null)
    const r = await importaBackup(f)
    setOccupato(false)
    if (r.ok) setMsg({ ok: true, testo: `Backup importato: ${Object.entries(r.conteggi).map(([k, v]) => `${k} ${v}`).join(', ')}` })
    else setMsg({ ok: false, testo: r.errore })
  }

  return (
    <section aria-labelledby="h-backup">
      <h2 id="h-backup" className="mt-8 text-xl font-bold text-orange-400">Backup</h2>
      <p className={vuoto}>I dati restano solo su questo dispositivo: esporta un backup per non perderli.</p>
      <p className="mt-2 text-zinc-200">Ultimo backup: {ultimo ? fmt(ultimo) : 'mai'}</p>
      {promemoria && <p role="status" className="mt-2 rounded-lg border border-orange-400 bg-zinc-900 p-3 text-orange-300">{giorni === null ? 'Non hai ancora fatto nessun backup.' : `Ultimo backup di ${giorni} giorni fa.`} Esportane uno ora.</p>}
      <div className="mt-3 grid gap-2">
        <button type="button" disabled={occupato} onClick={() => void prepara(true)} className={primario}>Prepara backup completo</button>
        <button type="button" disabled={occupato} onClick={() => void prepara(false)} className={secondario}>Prepara backup senza foto</button>
        {pronto && (
          <div className="rounded-xl border border-orange-400 bg-zinc-900 p-3">
            <p className="text-zinc-100">Backup pronto ({pronto.conFoto ? 'con foto' : 'senza foto'}): {pronto.file.name}</p>
            <button type="button" onClick={condividi} className={`${primario} mt-2 w-full`}>Condividi / Salva backup</button>
          </div>
        )}
        <label className={`${secondario} flex cursor-pointer items-center justify-center`}>
          Importa backup
          <input type="file" accept=".zip,application/zip" className="sr-only" disabled={occupato}
            onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void scegli(f) }} />
        </label>
      </div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 ${msg.ok ? 'text-green-300' : 'text-red-300'}`}>{msg.testo}</p>}
      {file && <Conferma etichetta="Conferma importazione" testo={`Sostituirà profilo, schede, allenamenti e pesate; le foto ${file.conFoto ? 'verranno sostituite' : 'resteranno quelle attuali'}. Continuare?`} azione="Importa" onNo={() => setFile(null)} onSi={importa} />}
    </section>
  )
}

export default function Progressi() {
  const sedute = useLiveQuery(() => db.sedute.toArray(), [])
  const lista = sedute ?? []
  return (
    <section className="pb-8">
      <h1 className="text-2xl font-bold text-orange-400">Progressi</h1>
      <Peso />
      <Forza sedute={lista} />
      <Volume sedute={lista} />
      <Storico sedute={lista} />
      <Foto />
      <Backup />
    </section>
  )
}

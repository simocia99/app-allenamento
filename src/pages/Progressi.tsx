import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { db, type FotoProgresso, type SedutaLog } from '../lib/db'
import { perId } from '../data/esercizi'
import { andamentoE1rm, eserciziRegistrati, GRUPPI, parseData, serieSettimanaliPerGruppo } from '../lib/statistiche'
import { ridimensiona } from '../lib/foto'
import { esportaBackup, importaBackup, infoBackup, nomeFileBackup } from '../lib/backup'
import { parseDecimale } from '../lib/numeri'
import { IconaAvanti } from '../components/Icone'

const primario = 'btn-primario'
const secondario = 'btn-secondario'
const campo = 'campo'
const card = 'card mt-3'
const vuoto = 'mt-2 text-slate-600'
const titolo = 'titolo-sezione mt-9'
const scelta = (on: boolean) => `min-h-[48px] flex-1 text-base ${on ? 'chip-on' : 'chip-off'}`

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
    <div className="card mt-3 h-60 w-full p-3 pt-4" role="img" aria-label={`Grafico ${etichetta}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dati} margin={{ top: 8, right: 12, bottom: 0, left: -4 }}>
          <CartesianGrid stroke="#cbd5e1" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="data" tickFormatter={breve} stroke="#94a3b8" tick={{ fill: '#475569', fontSize: 12 }} tickLine={false} minTickGap={24} />
          <YAxis stroke="#94a3b8" tick={{ fill: '#475569', fontSize: 12 }} tickLine={false} axisLine={false} domain={['auto', 'auto']} width={44} tickFormatter={(v: number) => String(v).replace('.', ',')} />
          <Tooltip labelFormatter={(l) => fmt(String(l))} formatter={(v) => [`${v} ${unita}`, etichetta]}
            contentStyle={{ background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(255,255,255,0.9)', borderRadius: 16, color: '#0f172a', boxShadow: '0 10px 30px -12px rgba(31,42,55,0.35)' }} />
          <Line type="monotone" dataKey={chiave} stroke="#5b7896" strokeWidth={3} dot={{ r: 4, fill: '#fff', stroke: '#4a6580', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#4a6580' }} isAnimationActive={false} />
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
      <h2 id="h-peso" className="titolo-sezione mt-7 lg:mt-9">Peso corporeo</h2>
      {!pesate || pesate.length === 0
        ? <p className={vuoto}>Nessuna pesata registrata. Aggiungi la prima qui sotto.</p>
        : <Grafico dati={pesate} chiave="kg" unita="kg" etichetta="Peso" />}
      <div className="mt-3 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Peso in kg</span>
          <input inputMode="decimal" placeholder="Peso (kg)" value={kg} onChange={e => setKg(e.target.value)} className={`${campo} rounded-full`} />
        </label>
        <button type="button" onClick={aggiungi} className={primario}>Aggiungi pesata</button>
      </div>
      {err && <p role="alert" className="mt-2 text-red-700">{err}</p>}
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
      <h2 id="h-forza" className={titolo}>Forza (1RM stimato)</h2>
      {ids.length === 0 ? <p className={vuoto}>Completa qualche allenamento per vedere l’andamento della forza.</p> : (
        <>
          <label className="campo-label mt-3 block">Esercizio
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
      <h2 id="h-vol" className={titolo}>Volume settimanale</h2>
      {righe.length === 0 ? <p className={vuoto}>Nessuna serie completata questa settimana.</p> : (
        <>
          <ul className={card}>
            {righe.map(g => (
              <li key={g} className="mb-3 last:mb-0">
                <div className="flex justify-between text-slate-800"><span className="capitalize">{g}</span><span className="font-medium">{per[g]} serie</span></div>
                <div className="mt-1.5 h-2.5 rounded-full bg-slate-900/[0.07]"><div className="h-2.5 rounded-full bg-gradient-to-r from-acciaio-400 to-acciaio-600" style={{ width: `${(per[g] / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-600">Riferimento: indicativamente 8–20 serie a settimana per i gruppi principali, in base a livello e obiettivo.</p>
        </>
      )}
    </section>
  )
}

function Battito({ sedute }: { sedute: SedutaLog[] }) {
  const dati = useMemo(() => sedute
    .filter(s => s.completata && s.watch?.fcMedia != null)
    .sort((a, b) => a.data.localeCompare(b.data))
    .map(s => ({ data: s.data, bpm: Math.round(s.watch!.fcMedia!) })), [sedute])
  if (dati.length < 2) return null
  return (
    <section aria-labelledby="h-battito">
      <h2 id="h-battito" className={titolo}>Battito medio per allenamento</h2>
      <Grafico dati={dati} chiave="bpm" unita="bpm" etichetta="Battito medio" />
      <p className="mt-2 text-sm text-slate-600">Valori calcolati dal Comando su una finestra di 2 ore: possono differire leggermente dall’app Fitness. Informativi, non medici.</p>
    </section>
  )
}

function Storico({ sedute }: { sedute: SedutaLog[] }) {
  const piani = useLiveQuery(() => db.piani.toArray(), [])
  const fatte = useMemo(() => sedute.filter(s => s.completata).sort((a, b) => b.data.localeCompare(a.data)), [sedute])
  const [aperta, setAperta] = useState<string | null>(null)
  return (
    <section aria-labelledby="h-storico">
      <h2 id="h-storico" className={titolo}>Storico sedute</h2>
      {fatte.length === 0 ? <p className={vuoto}>Nessuna seduta completata finora.</p> : (
        <ul className="mt-3 space-y-2">
          {fatte.map(s => {
            const nome = piani?.find(p => p.id === s.pianoId)?.sedute[s.indiceSeduta]?.nome
            const open = aperta === s.id
            const gruppi = new Map<string, typeof s.serie>()
            for (const x of s.serie) gruppi.set(x.esercizioId, [...(gruppi.get(x.esercizioId) ?? []), x])
            return (
              <li key={s.id} className="vetro overflow-hidden rounded-[24px]">
                <button type="button" aria-expanded={open} onClick={() => setAperta(open ? null : s.id)} className="flex min-h-[60px] w-full items-center justify-between rounded-[24px] px-5 text-left transition-colors hover:bg-white/40">
                  <span><span className="block font-medium text-slate-900">{fmt(s.data)}{nome ? ` · ${nome}` : ''}</span><span className="text-sm text-slate-600">{s.serie.length} serie</span>{s.watch && (s.watch.fcMedia != null || s.watch.fcMax != null || s.watch.kcal != null) && <span className="block text-sm text-slate-600"><span aria-hidden="true">♥</span> {[s.watch.fcMedia != null && s.watch.fcMax != null ? `${Math.round(s.watch.fcMedia)}/${Math.round(s.watch.fcMax)} bpm` : s.watch.fcMedia != null ? `${Math.round(s.watch.fcMedia)} bpm` : s.watch.fcMax != null ? `max ${Math.round(s.watch.fcMax)} bpm` : null, s.watch.kcal != null ? `${Math.round(s.watch.kcal)} kcal` : null].filter(Boolean).join(' · ')}</span>}</span>
                  <span aria-hidden className={`text-slate-600 transition-transform ${open ? '-rotate-90' : 'rotate-90'}`}><IconaAvanti size={18} /></span>
                </button>
                {open && (
                  <div className="border-t border-slate-900/[0.07] px-5 py-3">
                    {[...gruppi].map(([id, serie]) => (
                      <div key={id} className="mb-2 last:mb-0">
                        <p className="font-medium text-slate-900">{perId.get(id)?.nome ?? id}</p>
                        <p className="text-sm text-slate-700">{serie.map(x => `${x.kg} kg × ${x.rip}`).join(' · ')}</p>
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
      <h2 id="h-foto" className={titolo}>Foto progressi</h2>
      <div className={card}>
        <div role="radiogroup" aria-label="Vista" className="flex gap-2">
          {VISTE.map(([v, t]) => (
            <button key={v} type="button" role="radio" aria-checked={vista === v} onClick={() => setVista(v)}
              className={scelta(vista === v)}>{t}</button>
          ))}
        </div>
        <label className="campo-label mt-3 block">Data
          <input type="date" value={data} onChange={e => setData(e.target.value)} className={`${campo} mt-1 w-full`} />
        </label>
        <label className={`${primario} mt-4 flex w-full cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-notte-700 ${occupato ? 'opacity-50' : ''}`}>
          {occupato ? 'Salvataggio…' : 'Aggiungi foto'}
          <input type="file" accept="image/*" className="sr-only" disabled={occupato || !data}
            onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void aggiungi(f) }} />
        </label>
        {err && <p role="alert" className="mt-2 text-red-700">{err}</p>}
      </div>

      {foto.length === 0 ? <p className={vuoto}>Nessuna foto ancora. Aggiungine una per seguire i cambiamenti nel tempo.</p> : (
        <>
          <button type="button" onClick={() => setConfronta(c => !c)} aria-expanded={confronta} className={`${secondario} mt-3 w-full`}>{confronta ? 'Chiudi confronto' : 'Confronta'}</button>
          {confronta && (
            <div className={card}>
              <div role="radiogroup" aria-label="Vista confronto" className="flex gap-2">
                {VISTE.map(([v, t]) => (
                  <button key={v} type="button" role="radio" aria-checked={vc === v} onClick={() => setVc(v)}
                    className={scelta(vc === v)}>{t}</button>
                ))}
              </div>
              {dateVista.length < 2 ? <p className={vuoto}>Servono almeno due foto di “{VISTE.find(x => x[0] === vc)?.[1]}” in date diverse.</p> : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <label className="campo-label">Prima
                      <select value={dA} onChange={e => setDa(e.target.value)} className={`${campo} mt-1 w-full`}>{dateVista.slice().reverse().map(d => <option key={d} value={d}>{fmt(d)}</option>)}</select>
                    </label>
                    <label className="campo-label">Dopo
                      <select value={dB} onChange={e => setA(e.target.value)} className={`${campo} mt-1 w-full`}>{dateVista.map(d => <option key={d} value={d}>{fmt(d)}</option>)}</select>
                    </label>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {[fA, fB].map((f, i) => f && urls.get(f.id)
                      ? <figure key={i}><img src={urls.get(f.id)} alt={`${vc} del ${fmt(f.data)}`} className="w-full rounded-2xl" /><figcaption className="mt-1 text-center text-sm text-slate-600">{fmt(f.data)}</figcaption></figure>
                      : <div key={i} className="aspect-[3/4] rounded-2xl bg-acciaio-200" />)}
                  </div>
                </>
              )}
            </div>
          )}
          {perData.map(([d, fs]) => (
            <div key={d} className="mt-4">
              <h3 className="font-medium text-slate-900">{fmt(d)}</h3>
              <ul className="mt-2 grid grid-cols-3 gap-2">
                {fs.map(f => (
                  <li key={f.id} className="relative">
                    {urls.get(f.id) && <img src={urls.get(f.id)} alt={`${f.vista} del ${fmt(f.data)}`} className="aspect-[3/4] w-full rounded-2xl object-cover" />}
                    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/85 px-2 py-0.5 text-xs text-slate-800 backdrop-blur">{f.vista}</span>
                    <button type="button" aria-label={`Elimina foto ${f.vista} del ${fmt(f.data)}`} onClick={() => setDaEliminare(f)}
                      className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-lg text-slate-900 backdrop-blur">✕</button>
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
    <div role="alertdialog" aria-modal="true" aria-label={etichetta} className="dialogo-sfondo">
      <div className="dialogo">
        <p className="text-lg text-slate-900">{testo}</p>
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
      <h2 id="h-backup" className={titolo}>Backup</h2>
      <p className={vuoto}>I dati restano solo su questo dispositivo: esporta un backup per non perderli.</p>
      <p className="mt-2 text-slate-800">Ultimo backup: {ultimo ? fmt(ultimo) : 'mai'}</p>
      {promemoria && <p role="status" className="avviso mt-3">{giorni === null ? 'Non hai ancora fatto nessun backup.' : `Ultimo backup di ${giorni} giorni fa.`} Esportane uno ora.</p>}
      <div className="mt-3 grid gap-2">
        <button type="button" disabled={occupato} onClick={() => void prepara(true)} className={primario}>Prepara backup completo</button>
        <button type="button" disabled={occupato} onClick={() => void prepara(false)} className={secondario}>Prepara backup senza foto</button>
        {pronto && (
          <div className="vetro-forte rounded-[24px] p-4 ring-2 ring-acciaio-400/70">
            <p className="text-slate-900">Backup pronto ({pronto.conFoto ? 'con foto' : 'senza foto'}): {pronto.file.name}</p>
            <button type="button" onClick={condividi} className={`${primario} mt-2 w-full`}>Condividi / Salva backup</button>
          </div>
        )}
        <label className={`${secondario} flex cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-notte-700`}>
          Importa backup
          <input type="file" accept=".zip,application/zip" className="sr-only" disabled={occupato}
            onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void scegli(f) }} />
        </label>
      </div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 font-medium ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.testo}</p>}
      {file && <Conferma etichetta="Conferma importazione" testo={`Sostituirà profilo, schede, allenamenti e pesate; le foto (anche quella del profilo) ${file.conFoto ? 'verranno sostituite' : 'resteranno quelle attuali'}. Continuare?`} azione="Importa" onNo={() => setFile(null)} onSi={importa} />}
    </section>
  )
}

export default function Progressi() {
  const sedute = useLiveQuery(() => db.sedute.toArray(), [])
  const lista = sedute ?? []
  return (
    <section className="pb-8">
      <h1 className="titolo-pagina">I tuoi <b>progressi</b></h1>
      {/* ≥1024px: sezioni (grafici compresi) su due colonne */}
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
        <Peso />
        <Forza sedute={lista} />
        <Volume sedute={lista} />
        <Battito sedute={lista} />
        <Storico sedute={lista} />
        <div>
          <Foto />
          <Backup />
        </div>
      </div>
    </section>
  )
}

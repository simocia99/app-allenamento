import Dexie, { type Table } from 'dexie'
import type { Profilo } from '../types'

export type ProfiloRecord = Profilo & { id: 'me'; aggiornatoIl: string }
export interface Pesata { id: string; data: string; kg: number }
export interface SerieLog { esercizioId: string; kg: number; rip: number; rir: number }
export interface SedutaLog { id: string; pianoId: string; data: string; settimana: number; indiceSeduta: number; serie: SerieLog[]; completata: boolean }
export interface FotoProgresso { id: string; data: string; vista: 'fronte' | 'lato' | 'retro'; blob: Blob }
export interface Impostazione { chiave: string; valore: unknown }
/** Segnaposto: il Piano completo è definito dal Task 6. */
export type PianoRecord = { id: string; attivo: boolean; creatoIl: string } & Record<string, unknown>

class AppDb extends Dexie {
  profilo!: Table<ProfiloRecord, string>
  piani!: Table<PianoRecord, string>
  sedute!: Table<SedutaLog, string>
  pesate!: Table<Pesata, string>
  foto!: Table<FotoProgresso, string>
  impostazioni!: Table<Impostazione, string>
  constructor() {
    super('app-allenamento')
    this.version(1).stores({
      profilo: 'id',
      piani: 'id, attivo, creatoIl',
      sedute: 'id, pianoId, data',
      pesate: 'id, data',
      foto: 'id, data, vista',
      impostazioni: 'chiave',
    })
  }
}

export const db = new AppDb()

export async function leggiProfilo(): Promise<ProfiloRecord | undefined> {
  return db.profilo.get('me')
}

export async function salvaProfilo(p: Profilo): Promise<void> {
  const ora = new Date().toISOString()
  await db.transaction('rw', db.profilo, db.pesate, async () => {
    const ultima = await db.pesate.orderBy('data').last()
    if (!ultima || ultima.kg !== p.pesoKg) {
      await db.pesate.add({ id: crypto.randomUUID(), data: ora, kg: p.pesoKg })
    }
    await db.profilo.put({ ...p, id: 'me', aggiornatoIl: ora })
  })
}

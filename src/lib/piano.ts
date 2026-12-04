import { db } from './db'
import type { Piano } from './generatore'

/** Piano attivo più recente (undefined se non c'è). */
export async function leggiPianoAttivo(): Promise<Piano | undefined> {
  const tutti = await db.piani.toArray()
  return tutti.filter((p) => p.attivo).sort((a, b) => b.creatoIl.localeCompare(a.creatoIl))[0] ?? undefined
}

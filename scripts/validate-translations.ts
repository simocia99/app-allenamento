import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

type Source = { id: string; instructions: string[] }
type Tr = Record<string, { nome?: unknown; istruzioni?: unknown }>

const source: Source[] = JSON.parse(readFileSync(join(here, 'source/exercises.json'), 'utf8'))
const sourceById = new Map<string, Source>()
for (const s of source) sourceById.set(s.id, s)

const trDir = join(here, 'translations')
const files = readdirSync(trDir).filter((f) => f.endsWith('.json')).sort()

const seenIn = new Map<string, string>()
const translations = new Map<string, { nome?: unknown; istruzioni?: unknown }>()
const errors: string[] = []

for (const f of files) {
  const data: Tr = JSON.parse(readFileSync(join(trDir, f), 'utf8'))
  for (const [id, tr] of Object.entries(data)) {
    if (seenIn.has(id)) {
      errors.push(`id duplicato "${id}" in ${seenIn.get(id)} e ${f}`)
      continue
    }
    seenIn.set(id, f)
    translations.set(id, tr)
  }
}

for (const id of translations.keys()) {
  if (!sourceById.has(id)) errors.push(`id sconosciuto "${id}" (in traduzioni, non nella sorgente)`)
}

for (const s of source) {
  const tr = translations.get(s.id)
  if (!tr) {
    errors.push(`id mancante "${s.id}"`)
    continue
  }
  if (typeof tr.nome !== 'string' || tr.nome.trim() === '') {
    errors.push(`nome vuoto per "${s.id}"`)
  }
  if (!Array.isArray(tr.istruzioni)) {
    errors.push(`istruzioni non è un array per "${s.id}"`)
  } else if (tr.istruzioni.length !== s.instructions.length) {
    errors.push(
      `istruzioni: lunghezza ${tr.istruzioni.length} invece di ${s.instructions.length} per "${s.id}"`,
    )
  }
}

if (errors.length > 0) {
  for (const e of errors) console.error(`ERRORE: ${e}`)
  process.exit(1)
}

console.log(`OK ${source.length}`)

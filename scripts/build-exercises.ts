import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Esercizio } from '../src/types'
import { classify, type SourceExercise } from './classify'

const here = dirname(fileURLToPath(import.meta.url))
const source: SourceExercise[] = JSON.parse(readFileSync(join(here, 'source/exercises.json'), 'utf8'))

type Tr = Record<string, { nome: string; istruzioni: string[] }>
const trDir = join(here, 'translations')
const tr: Tr = {}
if (existsSync(trDir)) {
  for (const f of readdirSync(trDir).filter((f) => f.endsWith('.json')).sort()) {
    Object.assign(tr, JSON.parse(readFileSync(join(trDir, f), 'utf8')))
  }
}

let missing = 0
const out: Esercizio[] = source.map((s) => {
  const t = tr[s.id]
  if (!t) missing++
  return {
    id: s.id,
    nome: t?.nome ?? s.name,
    nomeEn: s.name,
    istruzioni: t?.istruzioni ?? s.instructions,
    ...classify(s),
    primari: s.primaryMuscles,
    secondari: s.secondaryMuscles,
    categoria: s.category,
    immagini: s.images,
  }
})

writeFileSync(join(here, '../src/data/exercises.it.json'), JSON.stringify(out))
console.log(`Scritti ${out.length} esercizi (${missing} senza traduzione)`)

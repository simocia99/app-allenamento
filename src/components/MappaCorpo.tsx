import type { KeyboardEvent } from 'react'
import { MUSCOLI, type RegioneId } from '../data/muscoli'

export type Vista = 'fronte' | 'retro'

export const NOME_REGIONE: Record<RegioneId, string> = {
  pettorale: 'Grande pettorale',
  deltoide_ant: 'Deltoide anteriore (parte clavicolare)',
  deltoide_lat: 'Deltoide laterale (parte acromiale)',
  deltoide_post: 'Deltoide posteriore (parte spinale)',
  bicipite: 'Bicipite brachiale',
  tricipite: 'Tricipite brachiale',
  avambraccio: "Muscoli dell'avambraccio",
  trapezio_sup: 'Trapezio, parte superiore',
  trapezio_medio: 'Trapezio, parte media e inferiore',
  gran_dorsale: 'Gran dorsale e grande rotondo',
  romboidi: 'Romboidi',
  erettori: 'Erettori della colonna',
  retto_addome: "Retto dell'addome",
  obliqui: "Obliqui dell'addome",
  glutei: 'Grande gluteo',
  medio_gluteo: 'Medio gluteo e tensore della fascia lata',
  quadricipite: 'Quadricipite femorale',
  ischiocrurali: 'Ischiocrurali (femorali)',
  adduttori: 'Adduttori della coscia',
  polpacci: 'Tricipite della sura (gastrocnemio e soleo)',
  tibiale_ant: 'Tibiale anteriore',
  collo: 'Muscoli del collo',
}

interface Forma { r?: RegioneId; d: string }

/*
 * Coordinate della metà sinistra dell'immagine (x 28–100) in un viewBox 200×440;
 * la metà destra è la stessa geometria specchiata. Proporzioni ~7,5 teste.
 */
const SAGOMA =
  'M100,10 C88,10 82,19 82,31 C82,43 86,51 92,56 L92,63 C86,67 76,69 66,71 C55,73 48,80 46,92 ' +
  'C43,104 43,118 42,132 C41,146 40,155 39,164 C36,180 33,200 32,222 C31,232 29,240 29,248 ' +
  'C29,257 34,263 38,258 C40,251 41,242 42,232 C44,216 48,198 51,180 C53,168 54,158 55,148 ' +
  'C56,138 58,128 60,120 C62,140 66,160 67,176 C66,188 63,200 62,214 C61,240 63,270 67,300 ' +
  'C69,316 71,326 71,336 C69,350 67,366 69,385 C71,400 73,410 73,418 C69,424 64,430 68,434 ' +
  'L92,434 C94,428 93,420 92,412 C93,396 94,370 93,352 C94,340 95,330 94,320 C96,300 98,270 99,242 ' +
  'L101,238 L101,10 Z'

const FRONTE: Forma[] = [
  // collo: sternocleidomastoideo
  { r: 'collo', d: 'M86,48 C89,56 93,64 98,71 L95,73 C90,66 86,58 84,51 Z' },
  // trapezio superiore visibile sopra la clavicola
  { r: 'trapezio_sup', d: 'M91,62 C84,66 75,69 67,71 C74,73 82,72 89,69 Z' },
  // deltoide
  { r: 'deltoide_lat', d: 'M64,72 C55,74 49,80 47,91 C45,102 45,112 46,121 C48,111 50,99 54,89 C57,81 61,76 64,72 Z' },
  { r: 'deltoide_ant', d: 'M66,73 C59,79 55,89 53,101 C52,110 53,117 55,122 C58,112 61,101 66,92 C69,86 70,78 66,73 Z' },
  // grande pettorale (fasci clavicolare e sternocostale)
  { r: 'pettorale', d: 'M98,74 L98,90 C88,90 78,88 69,87 C70,81 72,77 74,75 C82,74 90,73 98,74 Z' },
  { r: 'pettorale', d: 'M98,92 L98,118 C92,124 82,125 74,121 C67,118 62,113 58,110 C61,102 64,95 68,89 C78,91 88,92 98,92 Z' },
  // dentato anteriore (non mappato) e margine del gran dorsale
  { d: 'M62,124 C66,126 70,128 72,131 L64,132 Z M63,134 C67,136 71,138 73,141 L65,142 Z M64,144 C68,146 72,148 74,151 L66,152 Z' },
  { r: 'gran_dorsale', d: 'M60,119 C59,128 60,138 62,148 C63,140 63,130 64,122 Z' },
  // bicipite e brachiale
  { r: 'bicipite', d: 'M55,120 C50,126 47,138 46,150 C47,158 51,161 54,157 C56,147 57,133 55,120 Z' },
  { r: 'tricipite', d: 'M45,122 C43,134 42,146 42,157 L44,157 C44,145 45,133 47,124 Z' },
  // avambraccio: brachioradiale + flessori
  { r: 'avambraccio', d: 'M41,162 C37,176 34,192 33,208 C35,206 37,200 39,194 C42,182 45,172 47,164 C45,161 43,161 41,162 Z' },
  { r: 'avambraccio', d: 'M48,165 C46,178 42,194 39,212 C41,216 44,212 45,206 C47,194 50,180 53,166 C51,163 49,163 48,165 Z' },
  // retto dell'addome (intersezioni tendinee, linea alba al centro)
  { r: 'retto_addome', d: 'M98,124 L98,140 C94,141 90,141 87,140 C87,134 87,129 88,125 C91,124 95,123 98,124 Z' },
  { r: 'retto_addome', d: 'M98,143 L98,159 C94,160 90,160 87,159 L87,143 C90,142 94,142 98,143 Z' },
  { r: 'retto_addome', d: 'M98,162 L98,178 C94,179 90,179 87,178 L87,162 C90,161 94,161 98,162 Z' },
  { r: 'retto_addome', d: 'M98,181 L98,224 C95,222 92,214 90,206 C88,198 87,190 87,181 C90,180 94,180 98,181 Z' },
  // obliquo esterno
  { r: 'obliqui', d: 'M85,126 C78,128 70,130 64,128 C65,144 67,160 67,176 C66,186 65,192 67,197 C74,200 82,206 88,214 C86,202 85,190 85,176 C85,160 85,142 85,126 Z' },
  // tensore della fascia lata
  { r: 'medio_gluteo', d: 'M66,199 C63,207 62,216 63,228 C66,222 70,213 73,205 C71,202 69,200 66,199 Z' },
  // quadricipite: vasto laterale, retto femorale, vasto mediale
  { r: 'quadricipite', d: 'M64,232 C62,256 63,284 68,310 C70,320 73,326 76,327 C75,302 74,274 73,250 C71,242 68,236 64,232 Z' },
  { r: 'quadricipite', d: 'M76,212 C73,238 75,276 79,316 L86,318 C88,284 88,246 82,214 C80,211 78,210 76,212 Z' },
  { r: 'quadricipite', d: 'M87,288 C84,300 84,314 87,325 C92,325 95,318 94,307 C93,298 90,291 87,288 Z' },
  // sartorio (non mappato)
  { d: 'M74,206 C76,206 78,208 79,210 C84,240 88,270 92,302 L90,304 C86,272 81,240 74,206 Z' },
  // adduttori
  { r: 'adduttori', d: 'M93,222 C87,240 86,264 88,286 C92,272 96,256 99,242 L99,228 Z' },
  // tibiale anteriore
  { r: 'tibiale_ant', d: 'M75,340 C73,360 73,384 76,404 L79,404 C79,384 80,362 82,342 C80,339 77,338 75,340 Z' },
  // polpacci visibili di fronte (gastrocnemio mediale, peronieri/soleo laterali)
  { r: 'polpacci', d: 'M90,342 C88,354 88,370 90,384 C93,372 94,356 93,344 Z' },
  { r: 'polpacci', d: 'M71,350 C70,364 70,378 72,392 L74,390 C73,376 73,362 73,348 Z' },
]

const DETTAGLI_FRONTE =
  // clavicola, ombelico, rotula, linea inguinale
  'M98,72 C88,70 78,70 68,72 M95,200 a1.6,2 0 1,0 0.1,0 M80,322 C82,316 88,316 90,322 C91,330 88,336 85,336 C82,336 79,330 80,322 ' +
  'M68,200 C76,206 86,214 96,226'

const RETRO: Forma[] = [
  // collo (splenio) ai lati del trapezio
  { r: 'collo', d: 'M91,46 C91,52 91,58 90,62 L94,60 C95,55 95,50 95,46 Z' },
  // trapezio superiore
  { r: 'trapezio_sup', d: 'M99,44 C96,52 93,58 89,63 C82,67 73,69 66,72 C74,75 84,77 92,79 L99,82 Z' },
  // trapezio medio (lungo la spina della scapola) e inferiore
  { r: 'trapezio_medio', d: 'M99,84 C92,81 82,79 71,78 C78,84 86,90 92,96 L99,98 Z' },
  { r: 'trapezio_medio', d: 'M99,132 L93,126 C94,140 96,152 99,164 Z' },
  // romboidi (tra scapola e colonna)
  { r: 'romboidi', d: 'M99,100 L92,98 C89,106 89,116 92,124 L99,130 Z' },
  // deltoide
  { r: 'deltoide_lat', d: 'M64,72 C55,74 49,80 47,91 C45,102 45,112 46,121 C48,111 50,99 54,89 C57,81 61,76 64,72 Z' },
  { r: 'deltoide_post', d: 'M68,75 C60,80 55,90 53,101 C52,110 53,117 55,121 C58,111 62,101 68,93 C71,87 72,80 68,75 Z' },
  // infraspinato / piccolo rotondo (non mappati)
  { d: 'M71,82 C79,86 86,92 89,100 C88,110 86,118 82,122 C76,118 70,110 68,100 C68,92 69,86 71,82 Z' },
  // grande rotondo + gran dorsale
  { r: 'gran_dorsale', d: 'M66,104 C70,112 76,120 82,125 L79,130 C73,126 67,120 63,114 Z' },
  { r: 'gran_dorsale', d: 'M62,118 C64,138 66,158 68,178 C75,186 83,192 91,197 C90,180 90,164 92,148 C88,140 84,134 80,132 C73,128 67,123 62,118 Z' },
  // erettori della colonna
  { r: 'erettori', d: 'M99,136 L94,138 C90,158 89,182 91,204 C94,210 97,213 99,214 Z' },
  // obliquo esterno (fianco)
  { r: 'obliqui', d: 'M68,180 C67,188 66,194 66,200 C73,200 81,201 89,204 C83,196 76,188 68,180 Z' },
  // tricipite: capo laterale e capo lungo
  { r: 'tricipite', d: 'M47,112 C44,126 43,140 44,154 C46,158 48,158 50,155 C50,140 50,126 51,114 Z' },
  { r: 'tricipite', d: 'M52,108 C52,124 52,140 52,156 C55,158 57,154 57,148 C58,136 58,124 58,114 C56,110 54,108 52,108 Z' },
  // avambraccio: estensori
  { r: 'avambraccio', d: 'M41,162 C37,176 34,192 33,208 C35,206 37,200 39,194 C42,182 45,172 47,164 C45,161 43,161 41,162 Z' },
  { r: 'avambraccio', d: 'M48,165 C46,178 42,194 39,212 C41,216 44,212 45,206 C47,194 50,180 53,166 C51,163 49,163 48,165 Z' },
  // medio gluteo e grande gluteo
  { r: 'medio_gluteo', d: 'M65,200 C62,208 61,216 62,224 C70,218 80,212 90,208 C84,204 74,200 65,200 Z' },
  { r: 'glutei', d: 'M91,209 C79,213 68,221 63,233 C63,247 67,259 76,263 C86,266 94,262 99,255 L99,212 Z' },
  // vasto laterale visibile di lato
  { r: 'quadricipite', d: 'M63,240 C62,262 63,290 68,314 L71,314 C67,290 66,264 66,244 Z' },
  // ischiocrurali: bicipite femorale e semitendinoso/semimembranoso
  { r: 'ischiocrurali', d: 'M68,264 C67,286 69,306 74,326 L80,327 C80,304 80,284 80,266 C76,266 72,266 68,264 Z' },
  { r: 'ischiocrurali', d: 'M82,266 C82,288 84,308 86,326 L92,326 C94,304 95,284 96,262 C92,265 87,266 82,266 Z' },
  // grande adduttore (faccia mediale)
  { r: 'adduttori', d: 'M97,258 C96,270 95,282 94,296 C97,284 98,270 99,258 Z' },
  // tricipite della sura: gastrocnemio laterale, mediale, soleo
  { r: 'polpacci', d: 'M74,336 C70,350 70,366 74,382 C78,382 81,376 82,366 C82,354 80,342 79,334 Z' },
  { r: 'polpacci', d: 'M84,334 C84,346 85,360 86,374 C90,378 93,372 94,360 C94,348 92,340 89,334 Z' },
  { r: 'polpacci', d: 'M71,386 C72,396 74,404 77,410 L89,410 C91,400 92,390 92,380 C88,386 80,390 71,386 Z' },
]

const DETTAGLI_RETRO =
  // spina della scapola, cavo popliteo, tendine d'Achille
  'M70,80 C78,84 86,90 92,96 M76,330 C80,332 86,332 90,330 M80,410 C82,418 84,424 86,428 M99,60 L99,240'

export const REGIONI_VISTE: Record<RegioneId, Vista[]> = (() => {
  const out = {} as Record<RegioneId, Vista[]>
  const add = (forme: Forma[], v: Vista) => forme.forEach((f) => {
    if (!f.r) return
    out[f.r] ??= []
    if (!out[f.r].includes(v)) out[f.r].push(v)
  })
  add(FRONTE, 'fronte')
  add(RETRO, 'retro')
  return out
})()

function regioniDi(muscoli: string[]): Set<RegioneId> {
  const s = new Set<RegioneId>()
  for (const m of muscoli) for (const r of MUSCOLI[m]?.regione ?? []) s.add(r)
  return s
}

interface Props {
  primari: string[]
  secondari: string[]
  /** Regioni da evidenziare come primarie (es. regione selezionata nel catalogo). */
  regioniAttive?: RegioneId[]
  onRegione?: (r: RegioneId) => void
  className?: string
}

export default function MappaCorpo({ primari, secondari, regioniAttive = [], onRegione, className = '' }: Props) {
  const prim = regioniDi(primari)
  regioniAttive.forEach((r) => prim.add(r))
  const sec = regioniDi(secondari)
  const focusabili = new Set<RegioneId>()

  const classe = (r: RegioneId) => {
    const stato = prim.has(r) ? 'primario fill-red-500 stroke-red-300' : sec.has(r) ? 'secondario fill-orange-400 stroke-orange-200' : 'fill-zinc-700 stroke-zinc-600'
    const click = onRegione ? ' cursor-pointer active:brightness-150 focus:outline-none focus-visible:stroke-white focus-visible:[stroke-width:2]' : ''
    return `${stato}${click}`
  }

  const disegna = (forme: Forma[], specchio: boolean) =>
    forme.map((f, i) => {
      if (!f.r) return <path key={i} d={f.d} className="fill-zinc-700/50 stroke-zinc-600/70" strokeWidth={0.4} />
      const r = f.r
      const nome = NOME_REGIONE[r]
      // una sola tappa di tabulazione per regione; le copie specchiate sono solo cliccabili (gruppo aria-hidden)
      const primaVolta = !specchio && !focusabili.has(r)
      if (primaVolta) focusabili.add(r)
      const interattivo = !onRegione ? {} : specchio
        ? { onClick: () => onRegione(r) }
        : {
            role: 'button',
            'aria-label': nome,
            tabIndex: primaVolta ? 0 : -1,
            onClick: () => onRegione(r),
            onKeyDown: (ev: KeyboardEvent) => {
              if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onRegione(r) }
            },
          }
      return (
        <path key={i} d={f.d} data-regione={r} className={classe(r)} strokeWidth={0.7} strokeLinejoin="round" {...interattivo}>
          <title>{nome}</title>
        </path>
      )
    })

  const figura = (vista: Vista, forme: Forma[], dettagli: string, etichetta: string) => (
    <figure className="flex-1 text-center">
      <svg viewBox="0 0 200 440" data-vista={vista} className="mx-auto h-auto w-full max-w-[200px]" role="group" aria-label={`Vista ${etichetta.toLowerCase()}`}>
        <g>
          <path d={SAGOMA} className="fill-zinc-800" />
          <path d={SAGOMA} className="fill-zinc-800" transform="matrix(-1 0 0 1 200 0)" />
        </g>
        <g>{disegna(forme, false)}</g>
        <g transform="matrix(-1 0 0 1 200 0)" aria-hidden="true" data-specchio="">{disegna(forme, true)}</g>
        <g className="pointer-events-none fill-none stroke-zinc-600" strokeWidth={0.6} strokeLinecap="round">
          <path d={dettagli} />
          <path d={dettagli} transform="matrix(-1 0 0 1 200 0)" />
        </g>
      </svg>
      <figcaption className="mt-1 text-sm font-semibold uppercase tracking-wider text-zinc-400">{etichetta}</figcaption>
    </figure>
  )

  return (
    <div className={className}>
      <div className="flex items-start gap-2">
        {figura('fronte', FRONTE, DETTAGLI_FRONTE, 'Fronte')}
        {figura('retro', RETRO, DETTAGLI_RETRO, 'Retro')}
      </div>
      <ul className="mt-3 flex justify-center gap-5 text-sm text-zinc-300" aria-label="Legenda">
        <li className="flex items-center gap-2"><span className="inline-block h-3.5 w-3.5 rounded-sm bg-red-500" aria-hidden="true" />Primari</li>
        <li className="flex items-center gap-2"><span className="inline-block h-3.5 w-3.5 rounded-sm bg-orange-400" aria-hidden="true" />Secondari</li>
      </ul>
    </div>
  )
}

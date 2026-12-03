export type RegioneId =
  | 'pettorale' | 'deltoide_ant' | 'deltoide_lat' | 'deltoide_post' | 'bicipite' | 'tricipite'
  | 'avambraccio' | 'trapezio_sup' | 'trapezio_medio' | 'gran_dorsale' | 'romboidi' | 'erettori'
  | 'retto_addome' | 'obliqui' | 'glutei' | 'medio_gluteo' | 'quadricipite' | 'ischiocrurali'
  | 'adduttori' | 'polpacci' | 'tibiale_ant' | 'collo'

export interface MuscoloInfo {
  it: string
  anatomici: string[]
  regione: RegioneId[]
}

export const MUSCOLI: Record<string, MuscoloInfo> = {
  chest: { it: 'Petto', anatomici: ['Grande pettorale', 'Piccolo pettorale'], regione: ['pettorale'] },
  lats: { it: 'Dorsali', anatomici: ['Gran dorsale', 'Grande rotondo'], regione: ['gran_dorsale'] },
  'middle back': { it: 'Dorso medio', anatomici: ['Romboidi', 'Trapezio (parte media)', 'Grande rotondo'], regione: ['romboidi', 'trapezio_medio'] },
  traps: { it: 'Trapezi', anatomici: ['Trapezio (parte superiore, media, inferiore)'], regione: ['trapezio_sup', 'trapezio_medio'] },
  shoulders: { it: 'Spalle', anatomici: ['Deltoide (parte clavicolare, acromiale, spinale)'], regione: ['deltoide_ant', 'deltoide_lat', 'deltoide_post'] },
  biceps: { it: 'Bicipiti', anatomici: ['Bicipite brachiale', 'Brachiale'], regione: ['bicipite'] },
  triceps: { it: 'Tricipiti', anatomici: ['Tricipite brachiale'], regione: ['tricipite'] },
  forearms: { it: 'Avambracci', anatomici: ['Brachioradiale', 'Flessori del carpo', 'Estensori del carpo'], regione: ['avambraccio'] },
  abdominals: { it: 'Addominali', anatomici: ["Retto dell'addome", 'Obliquo esterno', 'Obliquo interno', "Trasverso dell'addome"], regione: ['retto_addome', 'obliqui'] },
  'lower back': { it: 'Lombari', anatomici: ['Erettori della colonna', 'Quadrato dei lombi'], regione: ['erettori'] },
  glutes: { it: 'Glutei', anatomici: ['Grande gluteo', 'Medio gluteo', 'Piccolo gluteo'], regione: ['glutei', 'medio_gluteo'] },
  quadriceps: { it: 'Quadricipiti', anatomici: ['Retto femorale', 'Vasto laterale', 'Vasto mediale', 'Vasto intermedio'], regione: ['quadricipite'] },
  hamstrings: { it: 'Femorali', anatomici: ['Bicipite femorale', 'Semitendinoso', 'Semimembranoso'], regione: ['ischiocrurali'] },
  calves: { it: 'Polpacci', anatomici: ['Gastrocnemio', 'Soleo'], regione: ['polpacci'] },
  adductors: { it: 'Adduttori', anatomici: ['Grande adduttore', 'Lungo adduttore', 'Gracile', 'Pettineo'], regione: ['adduttori'] },
  abductors: { it: 'Abduttori', anatomici: ['Medio gluteo', 'Piccolo gluteo', 'Tensore della fascia lata'], regione: ['medio_gluteo'] },
  neck: { it: 'Collo', anatomici: ['Sternocleidomastoideo', 'Splenio', 'Scaleni'], regione: ['collo'] },
}

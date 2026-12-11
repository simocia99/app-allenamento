/**
 * Calisthenics: esercizi nuovi, skill con scala di progressione, propedeutiche e potenziamento.
 *
 * Testi scritti con parole proprie (nessuna copia da libri o siti). Basi:
 * - progressioni delle tenute statiche e dinamiche: pratica dell'allenamento ginnico
 *   (Sommer 2008; Low 2016), principio di sovraccarico progressivo (ACSM 2009; NSCA 2016);
 * - anatomia funzionale (azioni articolari, muscoli): Prometheus, Anatomia generale e apparato locomotore;
 * - volume e frequenza: Schoenfeld et al. 2016, 2017.
 *
 * Convenzioni:
 * - id dei nuovi esercizi con prefisso `cali_`; `posa` = id senza prefisso (figura disegnata nel Task 2);
 * - categoria 'skill' = esercizio tecnico/propedeutico usato solo dal blocco skill (non entra nella scheda generica);
 *   categoria 'strength' = esercizio di base utilizzabile anche nella scheda normale;
 * - `attrezziAlternativi` = attrezzi con cui l'esercizio si fa ugualmente bene, oltre a `attrezzo`;
 * - `Skill.attrezzi` = gruppi alternativi: basta possederne uno per intero; `[]` = basta il pavimento (o il muro).
 * - Bandiera: serve un palo verticale robusto o una spalliera. Non esiste un attrezzo dedicato nella dotazione:
 *   per semplicità vale come 'sbarra' (nei parchi calisthenics sbarre e pali stanno insieme); la descrizione lo dice.
 */
import type { Attrezzo, Esercizio, Gruppo, Livello, Pattern, SkillId, Zona } from '../types'

export interface PassoSkill { esercizioId: string; obiettivo: { tipo: 'secondi' | 'ripetizioni'; min: number; max: number } }
export interface Skill {
  id: SkillId
  nome: string
  nomeEn: string
  descrizione: string
  /** Alternative: basta possedere tutti gli attrezzi di almeno un gruppo. `[]` = nessun attrezzo (pavimento/muro). */
  attrezzi: Attrezzo[][]
  zone: Zona[]
  passi: PassoSkill[]
  propedeutiche: string[]
  potenziamento: string[]
  livelloMinimo: Livello
}
export interface FonteCali { titolo: string; autore: string; anno: number; url?: string; nota?: string }

interface Dati {
  id: string
  nome: string
  nomeEn: string
  gruppo: Gruppo
  pattern: Pattern
  livello: Livello
  attrezzo: Attrezzo
  attrezziAlternativi?: Attrezzo[]
  primari: string[]
  secondari: string[]
  zone: Zona[]
  istruzioni: string[]
  errori: string[]
  sicurezza: string[]
  isometrico?: boolean
  categoria?: 'strength' | 'skill' | 'stretching'
  multiarticolare?: boolean
}

function es(d: Dati): Esercizio {
  return {
    categoria: 'skill',
    multiarticolare: true,
    ...d,
    posa: d.id.replace(/^cali_/, ''),
    immagini: [],
    calisthenics: true,
  }
}

// Frasi di sicurezza ricorrenti
const S_DOLORE = 'Fermati se compare dolore acuto o formicolio; se persiste chiedi un parere al medico o al fisioterapista.'
const S_POLSI = 'Prima della seduta scalda bene i polsi (circonduzioni, appoggi graduali a terra): qui portano gran parte del carico.'
const S_GOMITI_TESI = 'Le tenute a braccia tese caricano molto i tendini del gomito (soprattutto il bicipite): aumenta il tempo poco per volta, i tendini si adattano più lentamente dei muscoli.'
const S_SPALLA_EST = 'La spalla lavora in estensione estrema: entra nella posizione lentamente e solo nell’ampiezza che controlli, senza rimbalzi.'
const S_CADUTA = 'Allenati in uno spazio libero, con un materassino o un tappeto morbido, e impara prima come uscire in sicurezza.'

// ---------------------------------------------------------------------------
// PLANCHE
// ---------------------------------------------------------------------------
const PLANCHE_PRIMARI = ['shoulders', 'chest']
const PLANCHE_SECONDARI = ['triceps', 'biceps', 'abdominals', 'forearms', 'lower back', 'glutes']
const ZONE_PLANCHE: Zona[] = ['polso', 'gomito', 'spalla']

const planche: Esercizio[] = [
  es({
    id: 'cali_planche_lean', nome: 'Inclinazione in avanti da plank (planche lean)', nomeEn: 'Planche lean',
    gruppo: 'spalle', pattern: 'spinta_orizzontale', livello: 'principiante', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline'],
    primari: PLANCHE_PRIMARI, secondari: PLANCHE_SECONDARI, zone: ZONE_PLANCHE, isometrico: true,
    istruzioni: [
      'Parti in plank a braccia tese, mani all’altezza delle anche con le dita rivolte in avanti o leggermente all’esterno.',
      'Spingi il pavimento lontano: scapole aperte (protrazione) e abbassate, gomiti bloccati.',
      'Porta le spalle in avanti oltre le mani finché senti il carico sui polsi e sulla parte anteriore delle spalle, poi tieni.',
      'Corpo compatto: glutei contratti e bacino in leggera retroversione, come nell’hollow body.',
    ],
    errori: ['Gomiti piegati: il lavoro passa ai tricipiti e la posizione non serve alla planche.', 'Scapole che si avvicinano (petto che sprofonda) invece di spingere lontano il pavimento.', 'Schiena inarcata con il bacino che cade.'],
    sicurezza: [S_POLSI, 'Aumenta l’inclinazione di pochi centimetri alla volta.', S_DOLORE],
  }),
  es({
    id: 'cali_tuck_planche', nome: 'Planche raccolta (tuck planche)', nomeEn: 'Tuck planche',
    gruppo: 'spalle', pattern: 'spinta_orizzontale', livello: 'intermedio', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline'],
    primari: PLANCHE_PRIMARI, secondari: PLANCHE_SECONDARI, zone: ZONE_PLANCHE, isometrico: true,
    istruzioni: [
      'Accovacciato, mani a terra (o sulle paralleline) alla larghezza delle spalle, braccia tese.',
      'Inclinati in avanti finché i piedi si staccano, ginocchia raccolte al petto.',
      'Schiena arrotondata e scapole aperte e basse; il bacino sale all’altezza delle spalle.',
      'Tieni la posizione senza piegare i gomiti, poi appoggia i piedi con controllo.',
    ],
    errori: ['Gomiti piegati per “aiutarsi”.', 'Bacino più basso delle spalle: il peso non è abbastanza avanti.', 'Testa sollevata che fa chiudere le scapole.'],
    sicurezza: [S_POLSI, S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_advanced_tuck_planche', nome: 'Planche raccolta avanzata (advanced tuck planche)', nomeEn: 'Advanced tuck planche',
    gruppo: 'spalle', pattern: 'spinta_orizzontale', livello: 'avanzato', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline'],
    primari: PLANCHE_PRIMARI, secondari: PLANCHE_SECONDARI, zone: ZONE_PLANCHE, isometrico: true,
    istruzioni: [
      'Dalla tuck planche apri le anche: schiena piatta e parallela al pavimento.',
      'Le ginocchia restano piegate sotto il bacino, le cosce si allontanano dal petto.',
      'Spingi forte con le spalle in avanti per compensare la leva più lunga.',
      'Tieni il tempo previsto con gomiti bloccati.',
    ],
    errori: ['Schiena che resta arrotondata (è ancora una tuck).', 'Bacino che sale sopra le spalle e corpo inclinato.', 'Respiro trattenuto a lungo.'],
    sicurezza: [S_POLSI, S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_straddle_planche', nome: 'Planche a gambe divaricate (straddle planche)', nomeEn: 'Straddle planche',
    gruppo: 'spalle', pattern: 'spinta_orizzontale', livello: 'avanzato', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline'],
    primari: PLANCHE_PRIMARI, secondari: [...PLANCHE_SECONDARI, 'abductors'], zone: ZONE_PLANCHE, isometrico: true,
    istruzioni: [
      'Dall’advanced tuck distendi le gambe divaricate, tese e alla stessa altezza delle spalle.',
      'Gambe ampie accorciano la leva: più apri, più è facile.',
      'Glutei e addome contratti, punte tese, scapole aperte e basse.',
      'Tieni orizzontale e scendi con controllo.',
    ],
    errori: ['Gambe che cadono sotto la linea delle spalle.', 'Schiena inarcata per tenere su le gambe.', 'Gomiti che cedono.'],
    sicurezza: [S_POLSI, S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_full_planche', nome: 'Planche completa', nomeEn: 'Full planche',
    gruppo: 'spalle', pattern: 'spinta_orizzontale', livello: 'avanzato', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline'],
    primari: PLANCHE_PRIMARI, secondari: PLANCHE_SECONDARI, zone: ZONE_PLANCHE, isometrico: true,
    istruzioni: [
      'Corpo teso e orizzontale sostenuto solo dalle mani, gambe unite.',
      'Spalle molto avanti rispetto alle mani, scapole aperte e abbassate.',
      'Glutei contratti e bacino in retroversione per non inarcare.',
      'Tieni il tempo previsto, poi chiudi in tuck e appoggia i piedi.',
    ],
    errori: ['Gambe più basse del busto.', 'Lombari inarcati.', 'Gomiti flessi.'],
    sicurezza: [S_POLSI, S_GOMITI_TESI, 'Arrivaci solo dopo molti mesi di straddle stabile.', S_DOLORE],
  }),
  es({
    id: 'cali_pseudo_planche_push_up', nome: 'Piegamenti in pseudo planche', nomeEn: 'Pseudo planche push-up',
    gruppo: 'petto', pattern: 'spinta_orizzontale', livello: 'intermedio', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline'],
    primari: ['chest', 'shoulders'], secondari: ['triceps', 'abdominals', 'forearms'], zone: ZONE_PLANCHE,
    istruzioni: [
      'Plank con le mani all’altezza delle anche, dita verso l’esterno o all’indietro, spalle portate avanti oltre i polsi.',
      'Scendi piegando i gomiti vicino al corpo mantenendo l’inclinazione in avanti.',
      'Risali spingendo e, in alto, apri le scapole.',
      'Fase eccentrica lenta (2–3 s), concentrica controllata.',
    ],
    errori: ['Perdere l’inclinazione in avanti durante la discesa.', 'Gomiti aperti a 90° dal busto.', 'Bacino che cade.'],
    sicurezza: [S_POLSI, S_DOLORE],
  }),
  es({
    id: 'cali_condizionamento_polsi', nome: 'Condizionamento dei polsi a terra', nomeEn: 'Wrist conditioning',
    gruppo: 'mobilita', pattern: 'mobilita', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'stretching', multiarticolare: false,
    primari: ['forearms'], secondari: [], zone: ['polso'],
    istruzioni: [
      'In quadrupedia, mani sotto le spalle: sposta lentamente il peso avanti e indietro e di lato.',
      'Ripeti con le dita rivolte verso le ginocchia e poi con il dorso delle mani a terra, con poco peso.',
      'Chiudi con qualche sollevamento dei palmi tenendo le dita a terra.',
    ],
    errori: ['Caricare subito tutto il peso nelle posizioni nuove.', 'Fare movimenti bruschi o a scatti.'],
    sicurezza: ['Esercizio di preparazione: deve essere tollerabile, non doloroso.', S_DOLORE],
  }),
  es({
    id: 'cali_support_hold', nome: 'Tenuta in appoggio sulle braccia (support hold)', nomeEn: 'Support hold',
    gruppo: 'tricipiti', pattern: 'spinta_verticale', livello: 'principiante', attrezzo: 'parallele', attrezziAlternativi: ['anelli', 'paralleline'],
    primari: ['triceps', 'chest'], secondari: ['shoulders', 'lats', 'abdominals', 'forearms'], zone: ['spalla', 'gomito', 'polso'], isometrico: true,
    istruzioni: [
      'Sali in appoggio sulle parallele (o sugli anelli) con le braccia tese.',
      'Spalle abbassate lontano dalle orecchie, petto aperto, gomiti bloccati.',
      'Corpo dritto o leggermente hollow; agli anelli ruota i palmi in avanti tenendo gli anelli vicini al corpo.',
    ],
    errori: ['Spalle che salgono verso le orecchie (spalle “sprofondate”).', 'Gomiti piegati.', 'Agli anelli: braccia che si allargano.'],
    sicurezza: ['Se le spalle cedono verso l’alto scendi: la posizione sprofondata stressa l’articolazione.', S_DOLORE],
  }),
]

// ---------------------------------------------------------------------------
// BASE: spinte, core, sospensioni
// ---------------------------------------------------------------------------
const base: Esercizio[] = [
  es({
    id: 'cali_pike_push_up', nome: 'Piegamenti a V rovesciata (pike push-up)', nomeEn: 'Pike push-up',
    gruppo: 'spalle', pattern: 'spinta_verticale', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'strength',
    primari: ['shoulders', 'triceps'], secondari: ['chest', 'traps', 'abdominals'], zone: ['spalla', 'gomito', 'polso'],
    istruzioni: [
      'Mani a terra alla larghezza delle spalle, bacino alto: il corpo forma una V rovesciata.',
      'Piega i gomiti e porta la testa verso un punto davanti alle mani (testa e mani formano un triangolo).',
      'Spingi indietro fino a braccia tese, spalle verso le orecchie in alto.',
      'Per renderlo più difficile appoggia i piedi su un rialzo.',
    ],
    errori: ['Gomiti che si aprono di lato.', 'Testa che scende in verticale sulle mani invece che davanti.', 'Bacino che si abbassa trasformandolo in un piegamento normale.'],
    sicurezza: [S_POLSI, 'Scendi con controllo: non appoggiare la testa di colpo.'],
  }),
  es({
    id: 'cali_hollow_body', nome: 'Tenuta a barchetta (hollow body hold)', nomeEn: 'Hollow body hold',
    gruppo: 'addome', pattern: 'core', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'strength', multiarticolare: false,
    primari: ['abdominals'], secondari: ['quadriceps'], zone: ['schiena_bassa'], isometrico: true,
    istruzioni: [
      'Supino, zona lombare schiacciata a terra (bacino in retroversione).',
      'Solleva scapole e gambe tese da terra; braccia lungo i fianchi o tese oltre la testa.',
      'Tieni la forma a barchetta senza che la schiena si stacchi dal pavimento.',
      'Più facile: ginocchia piegate o braccia lungo il corpo.',
    ],
    errori: ['Lombari che si staccano da terra.', 'Collo in tensione con il mento che spinge in avanti.', 'Gambe troppo basse rispetto alla propria forza.'],
    sicurezza: ['Se senti la schiena bassa invece degli addominali alza le gambe o piegale.'],
  }),
  es({
    id: 'cali_arch_hold', nome: 'Tenuta in estensione da prono (arch hold)', nomeEn: 'Arch body hold',
    gruppo: 'lombari', pattern: 'core', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'strength', multiarticolare: false,
    primari: ['lower back', 'glutes'], secondari: ['hamstrings', 'middle back', 'shoulders'], zone: ['schiena_bassa'], isometrico: true,
    istruzioni: [
      'Prono, braccia tese oltre la testa.',
      'Solleva insieme petto, braccia e gambe di qualche centimetro, glutei contratti.',
      'Sguardo verso il pavimento per non piegare il collo all’indietro.',
    ],
    errori: ['Iperestendere il collo.', 'Sollevarsi troppo inarcando solo la zona lombare.'],
    sicurezza: ['Ampiezza piccola: l’obiettivo è la tensione, non l’altezza.', S_DOLORE],
  }),
  es({
    id: 'cali_archer_push_up', nome: 'Piegamenti ad arciere (archer push-up)', nomeEn: 'Archer push-up',
    gruppo: 'petto', pattern: 'spinta_orizzontale', livello: 'intermedio', attrezzo: 'corpo_libero', categoria: 'strength',
    primari: ['chest', 'triceps'], secondari: ['shoulders', 'abdominals'], zone: ['spalla', 'gomito', 'polso'],
    istruzioni: [
      'Plank con le mani molto larghe.',
      'Scendi verso una mano piegando quel gomito, mentre l’altro braccio resta teso di lato.',
      'Risali e alterna i lati, mantenendo il corpo rigido.',
    ],
    errori: ['Ruotare il busto verso il braccio che lavora.', 'Piegare anche il braccio “teso”.'],
    sicurezza: ['Scegli un’ampiezza che controlli: è un passaggio verso il piegamento a un braccio.', S_DOLORE],
  }),
  es({
    id: 'cali_ring_push_up', nome: 'Piegamenti agli anelli', nomeEn: 'Ring push-up',
    gruppo: 'petto', pattern: 'spinta_orizzontale', livello: 'intermedio', attrezzo: 'anelli', categoria: 'strength',
    primari: ['chest', 'triceps'], secondari: ['shoulders', 'abdominals', 'biceps'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'Anelli bassi (pochi cm da terra o più alti per facilitare), plank a braccia tese.',
      'Scendi tenendo gli anelli vicini al corpo e i gomiti vicini ai fianchi.',
      'In alto spingi fino a braccia tese ruotando un po’ i palmi in avanti.',
    ],
    errori: ['Anelli che si allargano durante la discesa.', 'Bacino che cade.', 'Scendere più in basso di quanto la spalla tolleri.'],
    sicurezza: ['L’instabilità aumenta la richiesta sulle spalle: inizia con anelli alti.', S_DOLORE],
  }),
  es({
    id: 'cali_dead_hang', nome: 'Sospensione passiva (dead hang)', nomeEn: 'Dead hang',
    gruppo: 'avambracci', pattern: 'tirata_verticale', livello: 'principiante', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: ['forearms'], secondari: ['lats', 'shoulders'], zone: ['spalla'], isometrico: true,
    istruzioni: [
      'Afferra la sbarra con presa prona alla larghezza delle spalle.',
      'Lasciati appendere con braccia tese e spalle rilassate verso le orecchie.',
      'Respira con calma e tieni il tempo previsto.',
    ],
    errori: ['Dondolare.', 'Presa con il pollice non chiuso quando la presa è debole.'],
    sicurezza: ['Scendi appena la presa cede, senza lasciarti cadere.', 'Con spalla dolorosa preferisci l’active hang con le scapole attive.'],
  }),
  es({
    id: 'cali_active_hang', nome: 'Sospensione attiva (active hang)', nomeEn: 'Active hang',
    gruppo: 'dorso', pattern: 'tirata_verticale', livello: 'principiante', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: ['lats', 'traps'], secondari: ['forearms', 'middle back'], zone: ['spalla'], isometrico: true,
    istruzioni: [
      'Dalla sospensione a braccia tese abbassa le scapole allontanando le spalle dalle orecchie.',
      'I gomiti restano tesi: si muovono solo le scapole (depressione e leggera retrazione).',
      'Tieni la posizione con il corpo leggermente hollow.',
    ],
    errori: ['Piegare i gomiti trasformandolo in una trazione.', 'Inarcare la schiena per salire.'],
    sicurezza: ['È la posizione di partenza di trazioni e leve: impara a sentirla bene prima di caricare.'],
  }),
  es({
    id: 'cali_rematore_anelli', nome: 'Rematore agli anelli', nomeEn: 'Ring row',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'principiante', attrezzo: 'anelli', categoria: 'strength',
    primari: ['middle back', 'lats'], secondari: ['biceps', 'shoulders', 'forearms', 'abdominals'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'Anelli all’altezza del petto, corpo inclinato all’indietro e teso, talloni a terra.',
      'Tira il petto verso gli anelli portando i gomiti indietro vicino ai fianchi e avvicinando le scapole.',
      'Torna giù lentamente fino a braccia tese.',
      'Più il corpo è orizzontale, più è difficile.',
    ],
    errori: ['Bacino che cede.', 'Tirare con il collo in avanti.', 'Discesa a peso morto.'],
    sicurezza: [S_DOLORE],
  }),
  es({
    id: 'cali_archer_pull_up', nome: 'Trazioni ad arciere (archer pull-up)', nomeEn: 'Archer pull-up',
    gruppo: 'dorso', pattern: 'tirata_verticale', livello: 'avanzato', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'], categoria: 'strength',
    primari: ['lats', 'biceps'], secondari: ['middle back', 'forearms', 'shoulders', 'abdominals'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'Presa molto larga alla sbarra.',
      'Sali verso una mano piegando quel braccio, mentre l’altro resta quasi teso lungo la sbarra.',
      'Scendi con controllo e alterna i lati.',
    ],
    errori: ['Slanci con le gambe.', 'Piegare entrambe le braccia allo stesso modo.'],
    sicurezza: ['Richiede trazioni solide (almeno 10 pulite) prima di provarlo.', S_DOLORE],
  }),
  es({
    id: 'cali_l_hang', nome: 'Tenuta a L in sospensione (L-hang)', nomeEn: 'L-hang',
    gruppo: 'addome', pattern: 'core', livello: 'intermedio', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'], categoria: 'strength',
    primari: ['abdominals'], secondari: ['quadriceps', 'lats', 'forearms'], zone: ['schiena_bassa', 'spalla'], isometrico: true,
    istruzioni: [
      'In sospensione attiva (scapole basse), solleva le gambe tese fino all’orizzontale.',
      'Bacino in retroversione e punte tese.',
      'Tieni senza dondolare; più facile con le ginocchia piegate.',
    ],
    errori: ['Gambe sotto l’orizzontale con la schiena inarcata.', 'Spalle rilassate e corpo che oscilla.'],
    sicurezza: ['Se i lombari si lamentano usa la versione a ginocchia piegate.'],
  }),
  es({
    id: 'cali_tuck_hang_raise', nome: 'Raccolta delle ginocchia in sospensione', nomeEn: 'Hanging tuck raise',
    gruppo: 'addome', pattern: 'core', livello: 'principiante', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'], categoria: 'strength',
    primari: ['abdominals'], secondari: ['quadriceps', 'forearms', 'lats'], zone: ['schiena_bassa'],
    istruzioni: [
      'Sospensione attiva alla sbarra.',
      'Porta le ginocchia al petto arrotolando il bacino verso l’alto (non solo flettendo le anche).',
      'Scendi lentamente senza dondolare.',
    ],
    errori: ['Usare lo slancio.', 'Fermarsi con le cosce parallele senza arrotolare il bacino.'],
    sicurezza: ['Movimento lento in discesa per proteggere la schiena bassa.'],
  }),
]

// ---------------------------------------------------------------------------
// FRONT LEVER
// ---------------------------------------------------------------------------
const FL_PRIMARI = ['lats']
const FL_SECONDARI = ['abdominals', 'middle back', 'shoulders', 'triceps', 'forearms', 'glutes']
const ZONE_LEVA: Zona[] = ['spalla', 'gomito']
const FL_ISTR_COMUNE = 'Braccia tese, scapole abbassate e retratte; spingi la sbarra verso le anche come se volessi “piegarla”.'

const frontLever: Esercizio[] = [
  es({
    id: 'cali_tuck_front_lever', nome: 'Leva frontale raccolta (tuck front lever)', nomeEn: 'Tuck front lever',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'intermedio', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: FL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Dalla sospensione attiva porta le ginocchia al petto e ruota all’indietro finché il busto è orizzontale.',
      FL_ISTR_COMUNE,
      'Schiena arrotondata, ginocchia vicine al petto, bacino all’altezza delle spalle.',
      'Tieni e scendi con controllo.',
    ],
    errori: ['Gomiti piegati.', 'Bacino più basso delle spalle.', 'Spalle che salgono verso le orecchie.'],
    sicurezza: [S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_advanced_tuck_front_lever', nome: 'Leva frontale raccolta avanzata (advanced tuck)', nomeEn: 'Advanced tuck front lever',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'intermedio', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: FL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Come la tuck, ma con la schiena piatta e le anche aperte a circa 90°.',
      FL_ISTR_COMUNE,
      'Le ginocchia restano piegate, le cosce verticali sotto il bacino.',
      'Tieni il busto orizzontale per il tempo previsto.',
    ],
    errori: ['Schiena ancora arrotondata.', 'Bacino che cade appena si aprono le anche.', 'Gomiti flessi.'],
    sicurezza: [S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_one_leg_front_lever', nome: 'Leva frontale a una gamba', nomeEn: 'One-leg front lever',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'avanzato', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: FL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Dall’advanced tuck distendi una gamba in linea con il busto, l’altra resta raccolta.',
      FL_ISTR_COMUNE,
      'Glutei contratti per non far scendere il bacino.',
      'Alterna la gamba tesa tra una serie e l’altra.',
    ],
    errori: ['Bacino ruotato verso la gamba tesa.', 'Gamba tesa sotto la linea del corpo.'],
    sicurezza: [S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_straddle_front_lever', nome: 'Leva frontale a gambe divaricate (straddle)', nomeEn: 'Straddle front lever',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'avanzato', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: [...FL_SECONDARI, 'abductors'], zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Corpo orizzontale sotto la sbarra con le gambe tese e divaricate.',
      FL_ISTR_COMUNE,
      'Bacino in retroversione: niente arco lombare.',
      'Tieni e richiudi in tuck per scendere.',
    ],
    errori: ['Schiena inarcata.', 'Gambe sotto l’orizzontale.', 'Gomiti piegati.'],
    sicurezza: [S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_full_front_lever', nome: 'Leva frontale completa (front lever)', nomeEn: 'Full front lever',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'avanzato', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: FL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Corpo teso e orizzontale, gambe unite, sotto la sbarra.',
      FL_ISTR_COMUNE,
      'Glutei e addome contratti, punte tese.',
      'Tieni il tempo previsto.',
    ],
    errori: ['Piedi più bassi delle spalle.', 'Lombari inarcati.', 'Gomiti flessi.'],
    sicurezza: [S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_front_lever_raise', nome: 'Sollevamenti in leva frontale (front lever raise)', nomeEn: 'Tuck front lever raise',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'intermedio', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: FL_SECONDARI, zone: ZONE_LEVA,
    istruzioni: [
      'Dalla sospensione attiva, a braccia tese, ruota il corpo raccolto fino alla posizione di leva (o fino alla verticale capovolta).',
      'Scendi lentamente alla sospensione senza piegare i gomiti.',
      'Allunga la leva (gambe più distese) quando diventa facile.',
    ],
    errori: ['Tirare con i bicipiti piegando i gomiti.', 'Usare lo slancio.'],
    sicurezza: [S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_front_lever_negativo', nome: 'Discesa controllata in leva frontale (negativo)', nomeEn: 'Front lever negative',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'intermedio', attrezzo: 'sbarra', attrezziAlternativi: ['anelli'],
    primari: FL_PRIMARI, secondari: FL_SECONDARI, zone: ZONE_LEVA,
    istruzioni: [
      'Sali in verticale capovolta raccolta (corpo sopra la sbarra a braccia tese).',
      'Scendi lentamente (3–5 s) passando per la posizione di leva nella variante che ti è più difficile.',
      'Arrivato in sospensione, appoggia i piedi e ripeti.',
    ],
    errori: ['Discesa veloce nel tratto più difficile.', 'Gomiti piegati.'],
    sicurezza: [S_GOMITI_TESI, 'Il lavoro eccentrico dà molto indolenzimento: poche ripetizioni, ben recuperate.'],
  }),
]

// ---------------------------------------------------------------------------
// BACK LEVER
// ---------------------------------------------------------------------------
const BL_PRIMARI = ['lats', 'chest']
const BL_SECONDARI = ['biceps', 'shoulders', 'abdominals', 'lower back', 'glutes', 'forearms']
const BL_ISTR_COMUNE = 'Braccia tese e spalle in estensione; tieni il corpo compatto e il bacino alla stessa altezza delle spalle.'

const backLever: Esercizio[] = [
  es({
    id: 'cali_skin_the_cat', nome: 'Rotazione all’indietro in sospensione (skin the cat)', nomeEn: 'Skin the cat',
    gruppo: 'spalle', pattern: 'isolamento', livello: 'principiante', attrezzo: 'anelli', attrezziAlternativi: ['sbarra'],
    primari: ['lats', 'shoulders'], secondari: ['abdominals', 'biceps', 'chest', 'forearms'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'In sospensione, raccogli le ginocchia e passa le gambe tra le braccia ruotando all’indietro.',
      'Scendi lentamente con i piedi verso terra dietro di te, fin dove la spalla lo consente.',
      'Risali con controllo seguendo lo stesso percorso e torna in sospensione.',
    ],
    errori: ['Lasciarsi cadere nella posizione finale.', 'Piegare i gomiti per accorciare la leva.'],
    sicurezza: [S_SPALLA_EST, 'Agli anelli bassi puoi appoggiare i piedi a terra per scaricare.', S_DOLORE],
  }),
  es({
    id: 'cali_german_hang', nome: 'Sospensione in estensione (german hang)', nomeEn: 'German hang',
    gruppo: 'spalle', pattern: 'mobilita', livello: 'principiante', attrezzo: 'anelli', attrezziAlternativi: ['sbarra'], multiarticolare: false,
    primari: ['shoulders', 'chest'], secondari: ['biceps', 'lats'], zone: ['spalla', 'gomito'], isometrico: true,
    istruzioni: [
      'Esegui uno skin the cat e fermati nella posizione finale, con il corpo appeso dietro le braccia.',
      'Spalle in estensione completa, braccia tese, petto in avanti.',
      'Tieni respirando, poi torna indietro lentamente.',
    ],
    errori: ['Lasciare le spalle “appese” senza tensione.', 'Gomiti piegati.'],
    sicurezza: [S_SPALLA_EST, 'Prime volte: piedi a terra con anelli bassi, poche decine di secondi in totale.', S_DOLORE],
  }),
  es({
    id: 'cali_tuck_back_lever', nome: 'Leva dorsale raccolta (tuck back lever)', nomeEn: 'Tuck back lever',
    gruppo: 'dorso', pattern: 'isolamento', livello: 'intermedio', attrezzo: 'anelli', attrezziAlternativi: ['sbarra'],
    primari: BL_PRIMARI, secondari: BL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Dal german hang (o dalla verticale capovolta raccolta) ruota fino a portare il busto orizzontale, a faccia in giù.',
      BL_ISTR_COMUNE,
      'Ginocchia raccolte al petto.',
      'Tieni e torna indietro con controllo.',
    ],
    errori: ['Bacino che cade.', 'Gomiti flessi.', 'Entrare a scatti.'],
    sicurezza: [S_SPALLA_EST, S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_advanced_tuck_back_lever', nome: 'Leva dorsale raccolta avanzata', nomeEn: 'Advanced tuck back lever',
    gruppo: 'dorso', pattern: 'isolamento', livello: 'avanzato', attrezzo: 'anelli', attrezziAlternativi: ['sbarra'],
    primari: BL_PRIMARI, secondari: BL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Come la tuck, ma con la schiena piatta e le anche aperte.',
      BL_ISTR_COMUNE,
      'Ginocchia piegate sotto il bacino.',
      'Tieni il tempo previsto.',
    ],
    errori: ['Schiena arrotondata.', 'Bacino più alto o più basso delle spalle.'],
    sicurezza: [S_SPALLA_EST, S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_straddle_back_lever', nome: 'Leva dorsale a gambe divaricate (straddle)', nomeEn: 'Straddle back lever',
    gruppo: 'dorso', pattern: 'isolamento', livello: 'avanzato', attrezzo: 'anelli', attrezziAlternativi: ['sbarra'],
    primari: BL_PRIMARI, secondari: [...BL_SECONDARI, 'abductors'], zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Corpo orizzontale a faccia in giù con le gambe tese e divaricate.',
      BL_ISTR_COMUNE,
      'Glutei contratti per evitare l’arco lombare.',
      'Tieni e richiudi in tuck per uscire.',
    ],
    errori: ['Arco lombare marcato.', 'Gambe sotto l’orizzontale.'],
    sicurezza: [S_SPALLA_EST, S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_full_back_lever', nome: 'Leva dorsale completa (back lever)', nomeEn: 'Full back lever',
    gruppo: 'dorso', pattern: 'isolamento', livello: 'avanzato', attrezzo: 'anelli', attrezziAlternativi: ['sbarra'],
    primari: BL_PRIMARI, secondari: BL_SECONDARI, zone: ZONE_LEVA, isometrico: true,
    istruzioni: [
      'Corpo teso, orizzontale e a faccia in giù, gambe unite.',
      BL_ISTR_COMUNE,
      'Addome e glutei contratti, punte tese.',
      'Tieni il tempo previsto.',
    ],
    errori: ['Corpo “a banana” con la schiena inarcata.', 'Gomiti flessi.'],
    sicurezza: [S_SPALLA_EST, S_GOMITI_TESI, S_DOLORE],
  }),
]

// ---------------------------------------------------------------------------
// VERTICALE
// ---------------------------------------------------------------------------
const HS_PRIMARI = ['shoulders']
const HS_SECONDARI = ['triceps', 'traps', 'abdominals', 'forearms']

const verticale: Esercizio[] = [
  es({
    id: 'cali_pike_hold', nome: 'Tenuta a V rovesciata con piedi rialzati (pike hold)', nomeEn: 'Elevated pike hold',
    gruppo: 'spalle', pattern: 'spinta_verticale', livello: 'principiante', attrezzo: 'corpo_libero',
    primari: HS_PRIMARI, secondari: HS_SECONDARI, zone: ['polso', 'spalla'], isometrico: true,
    istruzioni: [
      'Piedi su un rialzo (sedia, gradino, muro), mani a terra: il busto si avvicina alla verticale e le anche formano un angolo di circa 90°.',
      'Braccia tese accanto alle orecchie, spingi il pavimento allungandoti verso l’alto (scapole in elevazione e rotazione verso l’alto).',
      'Tieni la posizione respirando.',
    ],
    errori: ['Gomiti piegati.', 'Testa che spunta in avanti tra le braccia invece di restare in linea.', 'Spalle che non spingono (corpo “appeso” sulle spalle).'],
    sicurezza: [S_POLSI, S_DOLORE],
  }),
  es({
    id: 'cali_verticale_muro', nome: 'Verticale al muro, petto verso il muro', nomeEn: 'Chest-to-wall handstand',
    gruppo: 'spalle', pattern: 'spinta_verticale', livello: 'principiante', attrezzo: 'corpo_libero',
    primari: HS_PRIMARI, secondari: HS_SECONDARI, zone: ['polso', 'spalla'], isometrico: true,
    istruzioni: [
      'Di spalle al muro, mani a terra a una spanna dal muro; sali camminando con i piedi sul muro.',
      'Avvicina le mani al muro finché il corpo è quasi verticale, con il petto rivolto al muro.',
      'Linea dritta: braccia accanto alle orecchie, costole chiuse, glutei contratti, solo le punte sul muro.',
      'Scendi camminando con i piedi giù dal muro.',
    ],
    errori: ['Schiena inarcata (“a banana”).', 'Spalle che non spingono verso l’alto.', 'Mani troppo lontane dal muro.'],
    sicurezza: [S_POLSI, 'Impara prima a uscire: una mano si sposta di lato e ruoti scendendo con i piedi.', S_DOLORE],
  }),
  es({
    id: 'cali_kick_up', nome: 'Slancio alla verticale (kick-up)', nomeEn: 'Handstand kick-up',
    gruppo: 'spalle', pattern: 'spinta_verticale', livello: 'intermedio', attrezzo: 'corpo_libero',
    primari: HS_PRIMARI, secondari: [...HS_SECONDARI, 'glutes'], zone: ['polso', 'spalla'],
    istruzioni: [
      'In piedi a braccia alzate, fai un passo avanti e appoggia le mani a terra a braccia tese.',
      'Slancia la gamba posteriore e spingi con quella anteriore per salire in verticale, unendo le gambe in alto.',
      'Cerca il punto di equilibrio senza superarlo: una ripetizione conta se arrivi in alto controllato.',
      'Se superi l’equilibrio esci ruotando di lato (piroetta) o rotolando.',
    ],
    errori: ['Slancio troppo forte che fa cadere dall’altra parte.', 'Gomiti piegati all’appoggio.', 'Guardare troppo avanti inarcando la schiena.'],
    sicurezza: [S_CADUTA, S_POLSI],
  }),
  es({
    id: 'cali_verticale_libera', nome: 'Verticale libera', nomeEn: 'Freestanding handstand',
    gruppo: 'spalle', pattern: 'spinta_verticale', livello: 'intermedio', attrezzo: 'corpo_libero',
    primari: HS_PRIMARI, secondari: HS_SECONDARI, zone: ['polso', 'spalla'], isometrico: true,
    istruzioni: [
      'Sali in verticale senza appoggi (kick-up) con il corpo in linea.',
      'L’equilibrio si corregge con le dita e il palmo: premi con le dita se cadi in avanti, col palmo se cadi indietro.',
      'Spalle spinte verso l’alto, costole chiuse, gambe unite.',
      'Tieni il tempo previsto ed esci con controllo.',
    ],
    errori: ['Correggere piegando i gomiti.', 'Schiena inarcata.', 'Mani troppo strette o dita chiuse.'],
    sicurezza: [S_CADUTA, S_POLSI],
  }),
  es({
    id: 'cali_hspu_negativo', nome: 'Discesa lenta in verticale al muro (negativo)', nomeEn: 'Wall handstand push-up negative',
    gruppo: 'spalle', pattern: 'spinta_verticale', livello: 'intermedio', attrezzo: 'corpo_libero',
    primari: ['shoulders', 'triceps'], secondari: ['traps', 'chest', 'abdominals'], zone: ['polso', 'spalla', 'gomito', 'collo'],
    istruzioni: [
      'Verticale al muro (schiena o petto verso il muro), braccia tese.',
      'Scendi in 3–5 secondi piegando i gomiti, che restano in avanti e non si aprono di lato.',
      'Appoggia la testa su un cuscino o un tappeto piegato e scendi dalla verticale; ripeti.',
    ],
    errori: ['Scendere a peso morto nell’ultimo tratto.', 'Gomiti che si allargano.', 'Testa che arriva sotto le mani invece che davanti.'],
    sicurezza: ['Metti un cuscino sotto la testa: il collo non deve mai prendere carico di colpo.', S_POLSI, S_DOLORE],
  }),
]

// ---------------------------------------------------------------------------
// L-SIT → V-SIT
// ---------------------------------------------------------------------------
const LS_PRIMARI = ['abdominals']
const LS_SECONDARI = ['quadriceps', 'triceps', 'lats', 'forearms']
// spalla: l'appoggio in depressione scapolare carica la spalla (indicazione prudenziale)
const ZONE_LS: Zona[] = ['polso', 'gomito', 'spalla']
const LS_ISTR_APPOGGIO = 'Mani a terra accanto alle anche (o sulle paralleline), braccia tese, spingi in basso abbassando le spalle.'

const lsit: Esercizio[] = [
  es({
    id: 'cali_tuck_sit', nome: 'Tenuta raccolta in appoggio (tuck sit)', nomeEn: 'Tuck L-sit',
    gruppo: 'addome', pattern: 'core', livello: 'principiante', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline', 'parallele'],
    primari: LS_PRIMARI, secondari: LS_SECONDARI, zone: ZONE_LS, isometrico: true,
    istruzioni: [LS_ISTR_APPOGGIO, 'Solleva il bacino e i piedi da terra portando le ginocchia al petto.', 'Tieni senza far risalire le spalle.'],
    errori: ['Spalle alle orecchie.', 'Gomiti piegati.', 'Talloni che strisciano a terra.'],
    sicurezza: [S_POLSI, 'Sulle paralleline i polsi restano in posizione neutra: preferiscile se i polsi danno fastidio.'],
  }),
  es({
    id: 'cali_one_leg_l_sit', nome: 'L-sit a una gamba', nomeEn: 'One-leg L-sit',
    gruppo: 'addome', pattern: 'core', livello: 'principiante', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline', 'parallele'],
    primari: LS_PRIMARI, secondari: LS_SECONDARI, zone: ZONE_LS, isometrico: true,
    istruzioni: [LS_ISTR_APPOGGIO, 'Dalla tuck sit distendi una gamba in avanti all’orizzontale, l’altra resta raccolta.', 'Alterna la gamba tesa a ogni serie.'],
    errori: ['Gamba tesa che scende.', 'Ginocchio della gamba tesa piegato.'],
    sicurezza: [S_POLSI],
  }),
  es({
    id: 'cali_l_sit', nome: 'Tenuta a L (L-sit)', nomeEn: 'L-sit',
    gruppo: 'addome', pattern: 'core', livello: 'intermedio', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline', 'parallele'],
    primari: LS_PRIMARI, secondari: LS_SECONDARI, zone: ZONE_LS, isometrico: true,
    istruzioni: [LS_ISTR_APPOGGIO, 'Solleva le gambe tese e unite all’altezza delle anche: il corpo forma una L.', 'Punte tese, quadricipiti contratti, tieni il tempo previsto.'],
    errori: ['Ginocchia piegate.', 'Busto inclinato all’indietro.', 'Spalle sprofondate.'],
    sicurezza: [S_POLSI],
  }),
  es({
    id: 'cali_l_sit_alto', nome: 'L-sit alto (gambe sopra l’orizzontale)', nomeEn: 'High L-sit',
    gruppo: 'addome', pattern: 'core', livello: 'avanzato', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline', 'parallele'],
    primari: LS_PRIMARI, secondari: LS_SECONDARI, zone: ZONE_LS, isometrico: true,
    istruzioni: [LS_ISTR_APPOGGIO, 'Dalla L porta le gambe tese sopra l’orizzontale, spingendo il bacino un po’ indietro tra le mani.', 'Tieni chiudendo il più possibile l’angolo tra busto e gambe.'],
    errori: ['Busto che cade all’indietro invece di restare sopra le mani.', 'Ginocchia piegate.'],
    sicurezza: [S_POLSI, 'Serve buona flessibilità dei femorali: lavoraci anche fuori dalla skill.'],
  }),
  es({
    id: 'cali_v_sit', nome: 'Tenuta a V (V-sit)', nomeEn: 'V-sit',
    gruppo: 'addome', pattern: 'core', livello: 'avanzato', attrezzo: 'corpo_libero', attrezziAlternativi: ['paralleline', 'parallele'],
    primari: LS_PRIMARI, secondari: [...LS_SECONDARI, 'shoulders'], zone: ZONE_LS, isometrico: true,
    istruzioni: [LS_ISTR_APPOGGIO, 'Bacino spinto indietro e spalle in avanti, le gambe tese salgono verso il viso formando una V.', 'Tieni il tempo previsto.'],
    errori: ['Gomiti piegati per abbassare il bacino.', 'Gambe che si separano.'],
    sicurezza: [S_POLSI, 'Sulle paralleline è più accessibile: c’è spazio per le gambe tra le mani.'],
  }),
  es({
    id: 'cali_compressione', nome: 'Sollevamenti in compressione da seduto', nomeEn: 'Seated pike compression lift',
    gruppo: 'addome', pattern: 'core', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'strength', multiarticolare: false,
    primari: ['abdominals', 'quadriceps'], secondari: [], zone: ['anca'],
    istruzioni: [
      'Seduto con le gambe tese e unite, mani a terra accanto alle ginocchia (o alle cosce).',
      'Solleva entrambe le gambe tese di qualche centimetro tenendo il busto alto.',
      'Tieni un istante e riappoggia piano; ripeti.',
    ],
    errori: ['Busto che si inclina all’indietro.', 'Ginocchia piegate.'],
    sicurezza: ['Un crampo ai flessori dell’anca è frequente all’inizio: fermati e allunga.'],
  }),
]

// ---------------------------------------------------------------------------
// MUSCLE-UP
// ---------------------------------------------------------------------------
const MU_PRIMARI = ['lats', 'triceps']
const MU_SECONDARI = ['biceps', 'chest', 'shoulders', 'forearms', 'abdominals']
const ZONE_MU: Zona[] = ['spalla', 'gomito', 'polso']

const muscleUp: Esercizio[] = [
  es({
    id: 'cali_trazioni_esplosive', nome: 'Trazioni esplosive al petto', nomeEn: 'Explosive chest-to-bar pull-up',
    gruppo: 'dorso', pattern: 'tirata_verticale', livello: 'intermedio', attrezzo: 'sbarra', categoria: 'strength',
    primari: ['lats', 'biceps'], secondari: ['middle back', 'forearms', 'abdominals', 'shoulders'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'Sospensione attiva, presa prona poco più larga delle spalle.',
      'Tira il più veloce possibile cercando di portare il petto (sotto le clavicole) alla sbarra.',
      'Tira “verso le anche”, non verso il mento: i gomiti finiscono dietro il busto.',
      'Scendi con controllo.',
    ],
    errori: ['Kipping incontrollato con le gambe.', 'Fermarsi con il mento sopra la sbarra.'],
    sicurezza: ['Solo con trazioni pulite già solide (almeno 8).', S_DOLORE],
  }),
  es({
    id: 'cali_transizione_sbarra_bassa', nome: 'Transizione del muscle-up alla sbarra bassa', nomeEn: 'Low bar muscle-up transition',
    gruppo: 'dorso', pattern: 'tirata_verticale', livello: 'intermedio', attrezzo: 'sbarra', attrezziAlternativi: ['parallele'],
    primari: MU_PRIMARI, secondari: MU_SECONDARI, zone: ZONE_MU,
    istruzioni: [
      'Sbarra all’altezza del petto, piedi a terra in avanti; afferra la sbarra con presa prona.',
      'Tira con le braccia aiutandoti con le gambe e, arrivato con il petto alla sbarra, porta il busto sopra ruotando i polsi.',
      'Finisci in appoggio sopra la sbarra a braccia tese; torna giù e ripeti.',
    ],
    errori: ['Gomiti che si aprono di lato durante il passaggio.', 'Spingere troppo presto, prima che il petto sia alla sbarra.'],
    sicurezza: ['Serve a imparare il percorso: riduci l’aiuto delle gambe poco per volta.', S_DOLORE],
  }),
  es({
    id: 'cali_straight_bar_dip', nome: 'Dip alla sbarra', nomeEn: 'Straight bar dip',
    gruppo: 'tricipiti', pattern: 'spinta_verticale', livello: 'intermedio', attrezzo: 'sbarra',
    primari: ['triceps', 'chest'], secondari: ['shoulders', 'abdominals'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'In appoggio sopra la sbarra a braccia tese, sbarra all’altezza delle anche.',
      'Scendi piegando i gomiti e inclinando il busto in avanti finché la sbarra arriva vicino al petto.',
      'Spingi fino a braccia tese.',
    ],
    errori: ['Gambe troppo avanti che spostano il peso dietro la sbarra.', 'Discesa più profonda di quanto la spalla tolleri.'],
    sicurezza: [S_DOLORE],
  }),
  es({
    id: 'cali_muscle_up_negativo', nome: 'Muscle-up negativo', nomeEn: 'Muscle-up negative',
    gruppo: 'dorso', pattern: 'tirata_verticale', livello: 'intermedio', attrezzo: 'sbarra',
    primari: MU_PRIMARI, secondari: MU_SECONDARI, zone: ZONE_MU,
    istruzioni: [
      'Sali in appoggio sopra la sbarra con un salto o un rialzo.',
      'Scendi lentamente: dip, passaggio del petto sotto la sbarra, trazione all’indietro fino alla sospensione.',
      'Controlla soprattutto la transizione, dove i gomiti ruotano.',
    ],
    errori: ['Scendere di colpo nel passaggio.', 'Perdere la presa nella rotazione dei polsi.'],
    sicurezza: ['Poche ripetizioni ben recuperate: l’eccentrico affatica gomiti e spalle.', S_DOLORE],
  }),
  es({
    id: 'cali_muscle_up', nome: 'Muscle-up alla sbarra', nomeEn: 'Bar muscle-up',
    gruppo: 'dorso', pattern: 'tirata_verticale', livello: 'avanzato', attrezzo: 'sbarra',
    primari: MU_PRIMARI, secondari: MU_SECONDARI, zone: ZONE_MU,
    istruzioni: [
      'Sospensione con presa prona alla larghezza delle spalle (presa un po’ “sopra” la sbarra).',
      'Trazione esplosiva verso le anche; quando il petto supera la sbarra porta busto e gomiti sopra con una rotazione veloce.',
      'Finisci con un dip fino a braccia tese.',
      'Scendi controllando il percorso inverso.',
    ],
    errori: ['Salire un braccio alla volta (“chicken wing”).', 'Trazione troppo bassa che costringe a forzare la transizione.', 'Kipping eccessivo.'],
    sicurezza: ['Una ripetizione pulita vale più di tante “strappate”: la transizione forzata stressa spalle e gomiti.', S_DOLORE],
  }),
]

// ---------------------------------------------------------------------------
// BANDIERA (human flag)
// ---------------------------------------------------------------------------
const FLAG_PRIMARI = ['lats', 'shoulders', 'abdominals']
const FLAG_SECONDARI = ['triceps', 'forearms', 'glutes', 'abductors', 'traps']
const ZONE_FLAG: Zona[] = ['spalla', 'gomito', 'polso', 'schiena_bassa']
const FLAG_PRESA = 'Afferra il palo con le mani più larghe delle spalle: la mano in alto tira (presa prona), quella in basso spinge (presa supina o neutra) con il braccio teso.'

const bandiera: Esercizio[] = [
  es({
    id: 'cali_bandiera_supporto', nome: 'Bandiera verticale (supporto laterale al palo)', nomeEn: 'Vertical flag support',
    gruppo: 'spalle', pattern: 'core', livello: 'intermedio', attrezzo: 'sbarra',
    primari: FLAG_PRIMARI, secondari: FLAG_SECONDARI, zone: ZONE_FLAG, isometrico: true,
    istruzioni: [
      FLAG_PRESA,
      'Spingi con il braccio basso e tira con quello alto finché i piedi si staccano e il corpo resta verticale accanto al palo.',
      'Fianco e spalle compatti; tieni il tempo previsto.',
    ],
    errori: ['Braccio basso piegato.', 'Mani troppo vicine.', 'Corpo che ruota verso il palo.'],
    sicurezza: ['Usa un palo fisso e robusto (o una spalliera ben ancorata): niente pali da segnaletica.', S_DOLORE],
  }),
  es({
    id: 'cali_tuck_flag', nome: 'Bandiera raccolta (tuck flag)', nomeEn: 'Tuck human flag',
    gruppo: 'spalle', pattern: 'core', livello: 'avanzato', attrezzo: 'sbarra',
    primari: FLAG_PRIMARI, secondari: FLAG_SECONDARI, zone: ZONE_FLAG, isometrico: true,
    istruzioni: [FLAG_PRESA, 'Dalla bandiera verticale raccogli le ginocchia e porta il bacino all’altezza della mano bassa, busto quasi orizzontale.', 'Tieni il tempo previsto, poi scendi con controllo.'],
    errori: ['Bacino che cade sotto le mani.', 'Braccio basso che cede.'],
    sicurezza: ['Usa un palo fisso e robusto (o una spalliera ben ancorata).', S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_straddle_flag', nome: 'Bandiera a gambe divaricate (straddle flag)', nomeEn: 'Straddle human flag',
    gruppo: 'spalle', pattern: 'core', livello: 'avanzato', attrezzo: 'sbarra',
    primari: FLAG_PRIMARI, secondari: FLAG_SECONDARI, zone: ZONE_FLAG, isometrico: true,
    istruzioni: [FLAG_PRESA, 'Corpo orizzontale di fianco con le gambe tese e divaricate.', 'Fianco alto contratto, spalle spinte lontano dal palo; tieni.'],
    errori: ['Gambe che scendono verso terra.', 'Busto che ruota verso il pavimento.'],
    sicurezza: ['Usa un palo fisso e robusto (o una spalliera ben ancorata).', S_GOMITI_TESI, S_DOLORE],
  }),
  es({
    id: 'cali_bandiera', nome: 'Bandiera completa (human flag)', nomeEn: 'Full human flag',
    gruppo: 'spalle', pattern: 'core', livello: 'avanzato', attrezzo: 'sbarra',
    primari: FLAG_PRIMARI, secondari: FLAG_SECONDARI, zone: ZONE_FLAG, isometrico: true,
    istruzioni: [FLAG_PRESA, 'Corpo teso e orizzontale di fianco al palo, gambe unite.', 'Tieni il tempo previsto e scendi chiudendo prima in tuck.'],
    errori: ['Corpo inclinato con i piedi bassi.', 'Fianchi che cedono.'],
    sicurezza: ['Usa un palo fisso e robusto (o una spalliera ben ancorata).', S_GOMITI_TESI, S_DOLORE],
  }),
]

// ---------------------------------------------------------------------------
// PISTOL SQUAT
// ---------------------------------------------------------------------------
const PS_PRIMARI = ['quadriceps', 'glutes']
const PS_SECONDARI = ['hamstrings', 'adductors', 'calves', 'abdominals']
const ZONE_PS: Zona[] = ['ginocchio', 'anca', 'caviglia']

const pistol: Esercizio[] = [
  es({
    id: 'cali_pistol_assistito', nome: 'Pistol squat con appoggio', nomeEn: 'Assisted pistol squat',
    gruppo: 'quadricipiti', pattern: 'squat', livello: 'principiante', attrezzo: 'corpo_libero', attrezziAlternativi: ['anelli'],
    primari: PS_PRIMARI, secondari: PS_SECONDARI, zone: ZONE_PS,
    istruzioni: [
      'In piedi su una gamba, tieniti a un palo, a uno stipite o agli anelli; l’altra gamba tesa in avanti.',
      'Scendi fino in fondo tenendo il tallone a terra e il ginocchio in linea con il piede.',
      'Risali usando le mani solo quanto serve.',
    ],
    errori: ['Ginocchio che collassa verso l’interno (valgo).', 'Tallone che si stacca.', 'Tirarsi su solo con le braccia.'],
    sicurezza: ['Con ginocchio o anca doloranti scegli prima il box pistol alto.', S_DOLORE],
  }),
  es({
    id: 'cali_pistol_negativo', nome: 'Pistol squat negativo', nomeEn: 'Pistol squat negative',
    gruppo: 'quadricipiti', pattern: 'squat', livello: 'intermedio', attrezzo: 'corpo_libero',
    primari: PS_PRIMARI, secondari: PS_SECONDARI, zone: ZONE_PS,
    istruzioni: [
      'In piedi su una gamba, braccia avanti come contrappeso, l’altra gamba tesa in avanti.',
      'Scendi in 3–5 secondi fino in fondo senza appoggi.',
      'Appoggia l’altro piede e risali con due gambe; ripeti.',
    ],
    errori: ['Accelerare nell’ultimo tratto.', 'Ginocchio verso l’interno.'],
    sicurezza: ['Tieni un appoggio vicino per sicurezza.', S_DOLORE],
  }),
  es({
    id: 'cali_pistol', nome: 'Pistol squat (squat a una gamba)', nomeEn: 'Pistol squat',
    gruppo: 'quadricipiti', pattern: 'squat', livello: 'intermedio', attrezzo: 'corpo_libero',
    primari: PS_PRIMARI, secondari: PS_SECONDARI, zone: ZONE_PS,
    istruzioni: [
      'In piedi su una gamba, braccia avanti, l’altra gamba tesa in avanti sollevata da terra.',
      'Scendi fino in fondo: anca, ginocchio e caviglia si flettono insieme, tallone a terra.',
      'Risali spingendo con tutto il piede senza toccare terra con l’altra gamba.',
    ],
    errori: ['Valgo del ginocchio.', 'Rimbalzo in fondo.', 'Tallone sollevato per mancanza di mobilità della caviglia.'],
    sicurezza: ['La mobilità della caviglia (dorsiflessione) è spesso il limite: allenala a parte.', S_DOLORE],
  }),
]

// ---------------------------------------------------------------------------
// CASA: tirate e gambe a corpo libero con oggetti di casa (attrezzo 'altro' = tavolo, porta, sedia, gradino, divano)
// Completano le schede solo a corpo libero: tirate per bilanciare le spinte, femorali, polpacci, quadricipiti.
// ---------------------------------------------------------------------------
const casa: Esercizio[] = [
  es({
    id: 'cali_rematore_tavolo', nome: 'Rematore sotto il tavolo', nomeEn: 'Table row',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'principiante', attrezzo: 'altro', categoria: 'strength',
    primari: ['middle back', 'lats'], secondari: ['biceps', 'shoulders', 'forearms', 'abdominals'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'Serve un tavolo robusto: sdraiati supino sotto il bordo e afferralo con le mani alla larghezza delle spalle.',
      'Corpo teso dai talloni alle spalle (ginocchia piegate per renderlo più facile): tira il petto verso il bordo portando i gomiti indietro.',
      'Scendi lentamente fino a braccia tese senza far cedere il bacino.',
    ],
    errori: ['Bacino che cede verso il pavimento.', 'Tirare portando il mento avanti invece di stringere le scapole.'],
    sicurezza: ['Usa solo un tavolo pesante e stabile che non possa ribaltarsi: prova prima tirando piano.', S_DOLORE],
  }),
  es({
    id: 'cali_rematore_asciugamano', nome: 'Rematore con asciugamano alla porta', nomeEn: 'Towel door row',
    gruppo: 'dorso', pattern: 'tirata_orizzontale', livello: 'principiante', attrezzo: 'altro', categoria: 'strength',
    primari: ['middle back', 'lats'], secondari: ['biceps', 'forearms', 'shoulders'], zone: ['spalla', 'gomito'],
    istruzioni: [
      'Serve una porta robusta e un asciugamano: passalo attorno alle due maniglie della porta chiusa e afferra i due capi.',
      'Piedi vicini alla porta, inclinati all’indietro a braccia tese con il corpo dritto.',
      'Tira il petto verso la porta portando i gomiti indietro, poi torna giù lentamente; più i piedi sono vicini alla porta, più è difficile.',
    ],
    errori: ['Piegarsi alle anche invece di restare dritti.', 'Strappi nella fase di tirata.'],
    sicurezza: ['La porta deve essere chiusa (meglio a chiave) e aprirsi dalla parte opposta alla tua; controlla che le maniglie reggano.', S_DOLORE],
  }),
  es({
    id: 'cali_ytw_prono', nome: 'Y-T-W da prono', nomeEn: 'Prone Y-T-W raise',
    gruppo: 'spalle', pattern: 'isolamento', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'strength', multiarticolare: false,
    primari: ['shoulders', 'middle back'], secondari: ['traps', 'lower back'], zone: ['spalla'],
    istruzioni: [
      'Sdraiati a pancia in giù con la fronte su un asciugamano, pollici verso l’alto.',
      'Solleva le braccia tese a Y sopra la testa, poi a T di lato, poi piega i gomiti e portali verso i fianchi a W, stringendo le scapole verso il basso e verso la colonna.',
      'Tieni 1–2 secondi in ogni posizione e torna giù con controllo: Y, T e W insieme sono una ripetizione.',
    ],
    errori: ['Sollevare il petto inarcando la schiena invece di muovere le braccia.', 'Spalle che salgono verso le orecchie.'],
    sicurezza: ['Movimento piccolo e senza dolore: se la spalla pizzica riduci l’ampiezza.'],
  }),
  es({
    id: 'cali_bulgaro_sedia', nome: 'Split squat bulgaro con piede sulla sedia', nomeEn: 'Bulgarian split squat (chair)',
    gruppo: 'quadricipiti', pattern: 'affondo', livello: 'principiante', attrezzo: 'altro', categoria: 'strength',
    primari: ['quadriceps', 'glutes'], secondari: ['hamstrings', 'adductors', 'calves'], zone: ['ginocchio', 'anca'],
    istruzioni: [
      'Serve una sedia appoggiata al muro: dai le spalle alla sedia e metti il dorso del piede posteriore sul sedile, il piede anteriore un passo lungo davanti.',
      'Scendi in verticale finché la coscia anteriore è quasi parallela al pavimento, con il busto appena inclinato in avanti.',
      'Risali spingendo con tutto il piede anteriore; fai tutte le ripetizioni e poi cambia gamba (i valori sono per gamba).',
    ],
    errori: ['Ginocchio anteriore che collassa verso l’interno.', 'Piede anteriore troppo vicino alla sedia, con il tallone che si stacca.'],
    sicurezza: ['La sedia va contro il muro perché non scivoli; se perdi l’equilibrio tieniti a una parete.', S_DOLORE],
  }),
  es({
    id: 'cali_shrimp_squat', nome: 'Shrimp squat (squat a una gamba con piede dietro)', nomeEn: 'Shrimp squat',
    gruppo: 'quadricipiti', pattern: 'squat', livello: 'intermedio', attrezzo: 'corpo_libero', categoria: 'strength',
    primari: ['quadriceps'], secondari: ['glutes', 'hamstrings', 'calves', 'abdominals'], zone: ['ginocchio', 'anca', 'caviglia'],
    istruzioni: [
      'In piedi su una gamba, piega l’altra dietro di te (puoi tenere il piede con la mano dello stesso lato).',
      'Scendi lentamente finché il ginocchio posteriore sfiora un cuscino a terra, busto inclinato in avanti e braccio libero avanti.',
      'Risali con la sola gamba d’appoggio; i valori sono per gamba.',
    ],
    errori: ['Lasciarsi cadere nell’ultimo tratto.', 'Ginocchio d’appoggio che va verso l’interno.'],
    sicurezza: ['Metti un cuscino sotto il ginocchio posteriore; all’inizio scendi solo fino a dove controlli.', S_DOLORE],
  }),
  es({
    id: 'cali_calf_gradino', nome: 'Calf raise a una gamba sul gradino', nomeEn: 'Single-leg calf raise (step)',
    gruppo: 'polpacci', pattern: 'isolamento', livello: 'principiante', attrezzo: 'altro', categoria: 'strength', multiarticolare: false,
    primari: ['calves'], secondari: [], zone: ['caviglia'],
    istruzioni: [
      'Serve un gradino: salici con l’avampiede di una gamba, tallone nel vuoto, e tieniti al corrimano o al muro.',
      'Scendi lentamente con il tallone sotto il livello del gradino.',
      'Sali sulla punta il più in alto possibile, tieni 1 secondo e riscendi; i valori sono per gamba.',
    ],
    errori: ['Rimbalzare in fondo.', 'Fermarsi a metà movimento.'],
    sicurezza: ['Tieniti sempre a un appoggio: sul gradino è facile perdere l’equilibrio.', 'Con dolore al tendine d’Achille fermati e chiedi un parere.'],
  }),
  es({
    id: 'cali_stacco_una_gamba', nome: 'Stacco rumeno a una gamba a corpo libero', nomeEn: 'Single-leg Romanian deadlift',
    gruppo: 'femorali', pattern: 'hinge', livello: 'principiante', attrezzo: 'corpo_libero', categoria: 'strength',
    primari: ['hamstrings', 'glutes'], secondari: ['lower back', 'adductors', 'calves'], zone: ['schiena_bassa', 'anca'],
    istruzioni: [
      'In piedi su una gamba con il ginocchio appena sbloccato, braccia lungo il corpo.',
      'Piegati in avanti dall’anca portando indietro la gamba libera tesa, schiena dritta, finché senti tirare dietro la coscia.',
      'Torna su spingendo l’anca in avanti; per renderlo più duro tieni in mano uno zaino o una tanica d’acqua. I valori sono per gamba.',
    ],
    errori: ['Arrotondare la schiena per scendere di più.', 'Bacino che ruota aprendosi verso l’esterno.'],
    sicurezza: ['Tieni un muro o una sedia a portata di mano per l’equilibrio.', S_DOLORE],
  }),
  es({
    id: 'cali_leg_curl_asciugamano', nome: 'Leg curl con asciugamano sul pavimento', nomeEn: 'Sliding leg curl (towel)',
    gruppo: 'femorali', pattern: 'isolamento', livello: 'principiante', attrezzo: 'altro', categoria: 'strength', multiarticolare: false,
    primari: ['hamstrings'], secondari: ['glutes', 'calves'], zone: ['ginocchio', 'schiena_bassa'],
    istruzioni: [
      'Serve un pavimento liscio e un asciugamano: supino, talloni sull’asciugamano (o in calzini), braccia a terra lungo i fianchi.',
      'Solleva il bacino in ponte e fai scivolare i talloni lontano fino a gambe quasi tese, tenendo il bacino alto.',
      'Riporta i talloni verso i glutei tirando con i femorali; più facile a due gambe, più difficile con una.',
    ],
    errori: ['Bacino che scende mentre le gambe si allungano.', 'Spingere inarcando la schiena.'],
    sicurezza: ['Il pavimento deve essere liscio (parquet o piastrelle) e l’asciugamano deve scorrere senza impuntarsi.', S_DOLORE],
  }),
  es({
    id: 'cali_nordic_curl', nome: 'Nordic curl (discesa lenta sui femorali)', nomeEn: 'Nordic hamstring curl',
    gruppo: 'femorali', pattern: 'isolamento', livello: 'intermedio', attrezzo: 'altro', categoria: 'strength', multiarticolare: false,
    primari: ['hamstrings'], secondari: ['glutes', 'calves', 'lower back'], zone: ['ginocchio'],
    istruzioni: [
      'Serve un divano o un mobile basso e pesante: in ginocchio su un cuscino, blocca i talloni sotto il bordo.',
      'Corpo dritto dalle ginocchia alla testa, scendi in avanti il più lentamente possibile frenando con i femorali.',
      'Quando non riesci più a frenare appoggia le mani a terra, spingi per tornare su e ripeti: 3–6 discese lente bastano.',
    ],
    errori: ['Piegarsi alle anche per accorciare la leva.', 'Lasciarsi cadere nella seconda metà senza frenare.'],
    sicurezza: ['È molto intenso: inizia con poche discese e aspettati indolenzimento nei giorni dopo.', 'Il mobile non deve spostarsi; metti un cuscino sotto le ginocchia.'],
  }),
]

export const ESERCIZI_CALI: Esercizio[] = [...planche, ...base, ...frontLever, ...backLever, ...verticale, ...lsit, ...muscleUp, ...bandiera, ...pistol, ...casa]

// ---------------------------------------------------------------------------
// Esercizi esistenti riusati
// ---------------------------------------------------------------------------

/** Esercizi del catalogo originale che richiedono sbarra/parallele/anelli: nuovo attrezzo (e diventano calisthenics). */
export const RIMAPPA_ATTREZZO: Record<string, Attrezzo> = {
  Pullups: 'sbarra',
  'Chin-Up': 'sbarra',
  'Scapular_Pull-Up': 'sbarra',
  'One_Arm_Chin-Up': 'sbarra',
  Mixed_Grip_Chin: 'sbarra',
  Side_To_Side_Chins: 'sbarra',
  Gironda_Sternum_Chins: 'sbarra',
  Hanging_Leg_Raise: 'sbarra',
  Hanging_Pike: 'sbarra',
  Body_Tricep_Press: 'sbarra',
  Gorilla_Chin_Crunch: 'sbarra',
  Wind_Sprints: 'sbarra',
  'V-Bar_Pullup': 'sbarra',
  'Wide-Grip_Rear_Pull-Up': 'sbarra',
  Inverted_Row: 'sbarra',
  Parallel_Bar_Dip: 'parallele',
  'Dips_-_Triceps_Version': 'parallele',
  'Dips_-_Chest_Version': 'parallele',
  Knee_Hip_Raise_On_Parallel_Bars: 'parallele',
  Ring_Dips: 'anelli',
  Muscle_Up: 'anelli',
  Kipping_Muscle_Up: 'anelli',
}

/** Integrazioni ai dati di esercizi esistenti (alternative di attrezzo, zone più prudenti, flag calisthenics). */
export const INTEGRAZIONI: Record<string, Partial<Esercizio>> = {
  Pullups: { attrezziAlternativi: ['anelli'] },
  'Chin-Up': { attrezziAlternativi: ['anelli'] },
  'Scapular_Pull-Up': { attrezziAlternativi: ['anelli'] },
  Hanging_Leg_Raise: { attrezziAlternativi: ['anelli'] },
  Inverted_Row: { attrezziAlternativi: ['anelli', 'parallele'] },
  'Handstand_Push-Ups': {
    calisthenics: true,
    zone: ['spalla', 'gomito', 'polso', 'collo'],
    errori: ['Gomiti che si aprono di lato.', 'Schiena inarcata con le gambe che scivolano sul muro.', 'Testa che sbatte a terra a fine discesa.'],
    sicurezza: ['Metti un cuscino sotto la testa e scendi sempre con controllo.', S_DOLORE],
  },
  Muscle_Up: { zone: ['spalla', 'gomito', 'polso'] },
  Kipping_Muscle_Up: { zone: ['spalla', 'gomito', 'polso'] },
  'Single-Leg_High_Box_Squat': { calisthenics: true, sicurezza: ['Abbassa il box poco per volta: è il primo passo verso il pistol squat.'] },
  // affondi a corpo libero: nessun attrezzo, lavoro vero per i quadricipiti nelle schede a corpo libero
  Bodyweight_Walking_Lunge: { attrezzo: 'corpo_libero', calisthenics: true },
  // i piegamenti sono la spinta di base del calisthenics: contano per la prevalenza nel generatore
  Pushups: { calisthenics: true },
  'Push-Up_Wide': { calisthenics: true },
  'Push-Ups_With_Feet_Elevated': { calisthenics: true },
  'Incline_Push-Up': { calisthenics: true },
  'Push-Ups_-_Close_Triceps_Position': { calisthenics: true },
  'Single-Arm_Push-Up': { calisthenics: true },
}

// ---------------------------------------------------------------------------
// Skill
// ---------------------------------------------------------------------------
const sec = (esercizioId: string, min: number, max: number): PassoSkill => ({ esercizioId, obiettivo: { tipo: 'secondi', min, max } })
const rip = (esercizioId: string, min: number, max: number): PassoSkill => ({ esercizioId, obiettivo: { tipo: 'ripetizioni', min, max } })

export const SKILL: Record<SkillId, Skill> = {
  planche: {
    id: 'planche', nome: 'Planche', nomeEn: 'Planche',
    descrizione: 'Corpo orizzontale sostenuto solo dalle mani, a braccia tese. Richiede spalle anteriori, dentato anteriore e polsi molto forti: è una delle skill più lente da costruire.',
    attrezzi: [], zone: ['polso', 'gomito', 'spalla'], livelloMinimo: 'intermedio',
    passi: [sec('cali_planche_lean', 20, 30), sec('cali_tuck_planche', 10, 15), sec('cali_advanced_tuck_planche', 10, 15), sec('cali_straddle_planche', 6, 10), sec('cali_full_planche', 5, 10)],
    propedeutiche: ['cali_planche_lean', 'cali_pseudo_planche_push_up', 'cali_condizionamento_polsi', 'cali_support_hold'],
    potenziamento: ['Parallel_Bar_Dip', 'cali_pike_push_up', 'cali_hollow_body'],
  },
  front_lever: {
    id: 'front_lever', nome: 'Leva frontale', nomeEn: 'Front lever',
    descrizione: 'Corpo orizzontale a pancia in su, appeso alla sbarra o agli anelli a braccia tese. Lavora soprattutto il gran dorsale in estensione della spalla, con un forte impegno dell’addome.',
    attrezzi: [['sbarra'], ['anelli']], zone: ['spalla', 'gomito'], livelloMinimo: 'intermedio',
    passi: [sec('cali_tuck_front_lever', 10, 15), sec('cali_advanced_tuck_front_lever', 10, 15), sec('cali_one_leg_front_lever', 8, 12), sec('cali_straddle_front_lever', 6, 10), sec('cali_full_front_lever', 5, 10)],
    propedeutiche: ['cali_hollow_body', 'Scapular_Pull-Up', 'cali_active_hang'],
    potenziamento: ['Pullups', 'cali_rematore_anelli', 'Inverted_Row', 'cali_front_lever_raise', 'cali_front_lever_negativo'],
  },
  back_lever: {
    id: 'back_lever', nome: 'Leva dorsale', nomeEn: 'Back lever',
    descrizione: 'Corpo orizzontale a pancia in giù, con le braccia tese dietro il corpo. Richiede mobilità in estensione della spalla e tendini del bicipite ben preparati: si costruisce con pazienza, meglio agli anelli.',
    attrezzi: [['anelli'], ['sbarra']], zone: ['spalla', 'gomito'], livelloMinimo: 'intermedio',
    passi: [rip('cali_skin_the_cat', 3, 5), sec('cali_german_hang', 10, 20), sec('cali_tuck_back_lever', 10, 15), sec('cali_advanced_tuck_back_lever', 10, 15), sec('cali_straddle_back_lever', 6, 10), sec('cali_full_back_lever', 5, 10)],
    propedeutiche: ['cali_active_hang', 'cali_arch_hold', 'Chest_And_Front_Of_Shoulder_Stretch'],
    potenziamento: ['Pullups', 'Parallel_Bar_Dip', 'cali_hollow_body'],
  },
  verticale: {
    id: 'verticale', nome: 'Verticale', nomeEn: 'Handstand',
    descrizione: 'Equilibrio capovolto sulle mani a corpo dritto, dal muro alla verticale libera fino ai piegamenti in verticale. Polsi e spalle (in flessione completa) sono i punti da preparare; basta il pavimento e un muro.',
    attrezzi: [], zone: ['polso', 'spalla'], livelloMinimo: 'principiante',
    passi: [sec('cali_pike_hold', 20, 40), sec('cali_verticale_muro', 30, 60), rip('cali_kick_up', 5, 8), sec('cali_verticale_libera', 10, 30), rip('cali_hspu_negativo', 3, 5), rip('Handstand_Push-Ups', 3, 6)],
    propedeutiche: ['cali_condizionamento_polsi', 'cali_hollow_body', 'Round_The_World_Shoulder_Stretch'],
    potenziamento: ['cali_pike_push_up', 'Pushups', 'cali_support_hold'],
  },
  l_sit: {
    id: 'l_sit', nome: 'L-sit fino al V-sit', nomeEn: 'L-sit to V-sit',
    descrizione: 'Tenuta in appoggio sulle mani con le gambe tese davanti: prima a L, poi sempre più alte fino alla V. Si fa a terra o, più comodamente, sulle paralleline o sulle parallele.',
    attrezzi: [], zone: ['polso', 'gomito', 'spalla'], livelloMinimo: 'principiante',
    passi: [sec('cali_tuck_sit', 10, 20), sec('cali_one_leg_l_sit', 10, 15), sec('cali_l_sit', 10, 20), sec('cali_l_sit_alto', 5, 10), sec('cali_v_sit', 5, 10)],
    propedeutiche: ['cali_support_hold', 'cali_compressione', '90_90_Hamstring'],
    potenziamento: ['cali_hollow_body', 'Hanging_Leg_Raise', 'Parallel_Bar_Dip'],
  },
  muscle_up: {
    id: 'muscle_up', nome: 'Muscle-up', nomeEn: 'Muscle-up',
    descrizione: 'Dalla sospensione si passa sopra la sbarra in un unico movimento: trazione esplosiva, transizione e dip. Serve una base solida di trazioni e dip; spalle, gomiti e polsi lavorano molto nella transizione.',
    attrezzi: [['sbarra']], zone: ['spalla', 'gomito', 'polso'], livelloMinimo: 'intermedio',
    passi: [rip('cali_trazioni_esplosive', 3, 5), rip('cali_transizione_sbarra_bassa', 3, 5), rip('cali_straight_bar_dip', 5, 8), rip('cali_muscle_up_negativo', 2, 4), rip('cali_muscle_up', 1, 3)],
    propedeutiche: ['Scapular_Pull-Up', 'cali_active_hang', 'cali_hollow_body'],
    potenziamento: ['Pullups', 'Parallel_Bar_Dip', 'cali_archer_pull_up'],
  },
  bandiera: {
    id: 'bandiera', nome: 'Bandiera', nomeEn: 'Human flag',
    descrizione: 'Corpo orizzontale di fianco a un palo verticale: un braccio tira e l’altro spinge. Serve un palo fisso e robusto o una spalliera (nella dotazione conta come “sbarra”).',
    attrezzi: [['sbarra']], zone: ZONE_FLAG, livelloMinimo: 'intermedio',
    passi: [sec('cali_bandiera_supporto', 10, 20), sec('cali_tuck_flag', 5, 10), sec('cali_straddle_flag', 5, 10), sec('cali_bandiera', 5, 10)],
    propedeutiche: ['Side_Bridge', 'cali_active_hang', 'cali_pike_hold'],
    potenziamento: ['Pullups', 'cali_pike_push_up', 'Side_Jackknife'],
  },
  pistol_squat: {
    id: 'pistol_squat', nome: 'Pistol squat', nomeEn: 'Pistol squat',
    descrizione: 'Squat completo su una gamba sola con l’altra tesa in avanti. Unisce forza di quadricipite e gluteo, equilibrio e mobilità di caviglia e anca; basta il pavimento.',
    attrezzi: [], zone: ['ginocchio', 'anca', 'caviglia'], livelloMinimo: 'principiante',
    passi: [rip('Single-Leg_High_Box_Squat', 5, 8), rip('cali_pistol_assistito', 5, 8), rip('cali_pistol_negativo', 3, 5), rip('cali_pistol', 3, 5)],
    propedeutiche: ['Calf_Stretch_Hands_Against_Wall', 'Bodyweight_Squat', 'cali_hollow_body'],
    potenziamento: ['Bodyweight_Walking_Lunge', 'Single_Leg_Glute_Bridge', 'Step-up_with_Knee_Raise'],
  },
}

// ---------------------------------------------------------------------------
// Pose da disegnare (Task 2)
// ---------------------------------------------------------------------------
export const DESCRIZIONE_POSE: Record<string, string> = {
  planche_lean: 'Plank a braccia tese sul pavimento, spalle molto avanti oltre le mani, corpo dritto inclinato, piedi sulle punte.',
  tuck_planche: 'Sul pavimento, braccia tese verticali, busto orizzontale arrotondato, ginocchia raccolte al petto, piedi sollevati.',
  advanced_tuck_planche: 'Sul pavimento, braccia tese, schiena piatta orizzontale, anche a 90° con ginocchia piegate sotto il bacino, piedi sollevati.',
  straddle_planche: 'Sul pavimento, braccia tese, corpo orizzontale, gambe tese e divaricate (vista laterale: gambe in linea col busto).',
  full_planche: 'Sul pavimento, braccia tese, corpo completamente orizzontale e teso, gambe unite.',
  pseudo_planche_push_up: 'Piegamento a terra con mani all’altezza delle anche e spalle avanti; fotogrammi: braccia tese / petto vicino a terra.',
  condizionamento_polsi: 'In quadrupedia sul pavimento, mani sotto le spalle; fotogrammi: peso indietro / peso spostato avanti sui polsi.',
  support_hold: 'Alle parallele, in appoggio sulle braccia tese verticali, corpo verticale con piedi sollevati, spalle basse.',
  pike_push_up: 'V rovesciata a terra (bacino alto, gambe tese); fotogrammi: braccia tese / testa vicino a terra davanti alle mani.',
  hollow_body: 'Supino sul pavimento a barchetta: lombari a terra, scapole e gambe tese sollevate, braccia tese oltre la testa.',
  arch_hold: 'Prono sul pavimento, braccia tese oltre la testa; petto, braccia e gambe sollevati di poco.',
  archer_push_up: 'Piegamento a terra a mani larghe; fotogrammi: braccia tese / busto abbassato verso una mano con l’altro braccio teso di lato.',
  ring_push_up: 'Piegamento con mani sugli anelli bassi; fotogrammi: braccia tese / petto all’altezza degli anelli.',
  dead_hang: 'Appeso alla sbarra a braccia tese sopra la testa, corpo verticale rilassato, spalle verso le orecchie.',
  active_hang: 'Appeso alla sbarra a braccia tese, scapole abbassate (spalle lontane dalle orecchie), corpo verticale leggermente hollow.',
  rematore_anelli: 'Agli anelli, corpo teso inclinato all’indietro con talloni a terra; fotogrammi: braccia tese / petto agli anelli con gomiti indietro.',
  archer_pull_up: 'Alla sbarra con presa larghissima; fotogrammi: sospensione / mento sopra la sbarra verso una mano con l’altro braccio teso.',
  l_hang: 'Appeso alla sbarra a braccia tese, gambe tese sollevate all’orizzontale (L).',
  tuck_hang_raise: 'Appeso alla sbarra; fotogrammi: corpo verticale / ginocchia al petto con bacino arrotolato.',
  tuck_front_lever: 'Sotto la sbarra, braccia tese oblique, busto orizzontale a pancia in su, ginocchia raccolte al petto.',
  advanced_tuck_front_lever: 'Sotto la sbarra, braccia tese, schiena piatta orizzontale a pancia in su, anche a 90° e ginocchia piegate.',
  one_leg_front_lever: 'Sotto la sbarra, braccia tese, corpo orizzontale a pancia in su, una gamba tesa in linea, l’altra raccolta.',
  straddle_front_lever: 'Sotto la sbarra, braccia tese, corpo orizzontale a pancia in su, gambe tese divaricate.',
  full_front_lever: 'Sotto la sbarra, braccia tese, corpo completamente orizzontale a pancia in su, gambe unite.',
  front_lever_raise: 'Alla sbarra a braccia tese; fotogrammi: sospensione raccolta verticale / tuck front lever orizzontale.',
  front_lever_negativo: 'Alla sbarra a braccia tese; fotogrammi: capovolto raccolto sopra la linea della sbarra / tuck front lever orizzontale.',
  skin_the_cat: 'Agli anelli a braccia tese; fotogrammi: sospensione raccolta / corpo capovolto passato dietro le braccia con piedi verso terra.',
  german_hang: 'Agli anelli, braccia tese dietro il corpo (spalle in estensione), corpo appeso verso il basso a faccia avanti, piedi verso terra.',
  tuck_back_lever: 'Agli anelli, braccia tese lungo i fianchi, busto orizzontale a pancia in giù, ginocchia raccolte al petto.',
  advanced_tuck_back_lever: 'Agli anelli, braccia tese, schiena piatta orizzontale a pancia in giù, anche a 90° e ginocchia piegate.',
  straddle_back_lever: 'Agli anelli, braccia tese, corpo orizzontale a pancia in giù, gambe tese divaricate.',
  full_back_lever: 'Agli anelli, braccia tese, corpo completamente orizzontale a pancia in giù, gambe unite.',
  pike_hold: 'Mani a terra, piedi su un rialzo (muro/sedia), busto quasi verticale capovolto, anche a 90°, braccia tese accanto alle orecchie.',
  verticale_muro: 'Verticale capovolta col petto verso il muro, braccia tese, corpo dritto, punte dei piedi appoggiate al muro.',
  kick_up: 'A terra; fotogrammi: affondo con mani a terra e gamba posteriore slanciata / verticale con gambe unite.',
  verticale_libera: 'Verticale libera sul pavimento, braccia tese, corpo dritto e allineato, gambe unite.',
  hspu_negativo: 'Verticale al muro; fotogrammi: braccia tese / gomiti piegati con testa vicino a terra davanti alle mani.',
  tuck_sit: 'Seduto in appoggio sulle mani (a terra o sulle paralleline) a braccia tese, bacino sollevato, ginocchia raccolte al petto.',
  one_leg_l_sit: 'In appoggio sulle mani (a terra o sulle paralleline) a braccia tese, bacino sollevato, una gamba tesa orizzontale e l’altra raccolta.',
  l_sit: 'In appoggio sulle mani (a terra o sulle paralleline) a braccia tese, busto verticale, gambe tese unite orizzontali (L).',
  l_sit_alto: 'In appoggio sulle mani (a terra o sulle paralleline) a braccia tese, busto verticale, gambe tese inclinate verso l’alto oltre l’orizzontale.',
  v_sit: 'In appoggio sulle mani (a terra o sulle paralleline) a braccia tese, bacino indietro, gambe tese quasi verticali verso il viso (V).',
  compressione: 'Seduto a terra con gambe tese e mani accanto alle ginocchia; fotogrammi: gambe a terra / gambe sollevate di pochi cm.',
  trazioni_esplosive: 'Alla sbarra; fotogrammi: sospensione attiva / petto alla sbarra con gomiti dietro il busto.',
  transizione_sbarra_bassa: 'Sbarra bassa all’altezza del petto, piedi a terra avanti; fotogrammi: petto alla sbarra / appoggio sopra la sbarra a braccia tese.',
  straight_bar_dip: 'In appoggio sopra la sbarra; fotogrammi: braccia tese / gomiti piegati con petto vicino alla sbarra e busto inclinato avanti.',
  muscle_up_negativo: 'Alla sbarra; fotogrammi: appoggio sopra la sbarra a braccia tese / petto all’altezza della sbarra in transizione.',
  muscle_up: 'Alla sbarra; fotogrammi: sospensione / appoggio sopra la sbarra a braccia tese.',
  bandiera_supporto: 'Di fianco a un palo verticale, braccio alto che tira e braccio basso teso che spinge, corpo verticale con piedi sollevati.',
  tuck_flag: 'Di fianco a un palo verticale, braccia come nella bandiera, busto quasi orizzontale, ginocchia raccolte.',
  straddle_flag: 'Di fianco a un palo verticale, corpo orizzontale laterale, gambe tese divaricate.',
  bandiera: 'Di fianco a un palo verticale, corpo completamente orizzontale e teso di lato, gambe unite.',
  pistol_assistito: 'In piedi su una gamba tenendosi a un appoggio, l’altra gamba tesa avanti; fotogrammi: in piedi / squat profondo su una gamba.',
  pistol_negativo: 'Su una gamba con braccia avanti; fotogrammi: in piedi / discesa a metà su una gamba con l’altra tesa avanti.',
  pistol: 'Su una gamba con braccia avanti e l’altra gamba tesa sollevata; fotogrammi: in piedi / squat completo su una gamba.',
  rematore_tavolo: 'Supino sotto il bordo di un tavolo, talloni a terra e corpo teso inclinato; fotogrammi: braccia tese / petto al bordo con gomiti indietro.',
  rematore_asciugamano: 'In piedi con i piedi vicino alla porta, inclinato all’indietro tenendo un asciugamano alle maniglie; fotogrammi: braccia tese / gomiti indietro e corpo più verticale.',
  ytw_prono: 'Prono sul pavimento, gambe a terra; fotogrammi: braccia tese sollevate oltre la testa (Y) / gomiti piegati verso i fianchi (W).',
  bulgaro_sedia: 'Piede posteriore sul sedile di una sedia, piede anteriore avanti a terra; fotogrammi: in piedi / coscia anteriore quasi orizzontale.',
  shrimp_squat: 'Su una gamba, l’altra piegata dietro; fotogrammi: in piedi / squat profondo con il ginocchio posteriore vicino a terra.',
  calf_gradino: 'In piedi su una gamba, l’altra piegata dietro; fotogrammi: piede piatto / sulla punta con il tallone alto.',
  stacco_una_gamba: 'Su una gamba; fotogrammi: in piedi / busto quasi orizzontale con la gamba libera tesa all’indietro e le braccia verso terra.',
  leg_curl_asciugamano: 'Supino in ponte con le spalle e le mani a terra; fotogrammi: gambe quasi tese con i talloni lontani / talloni verso i glutei con il bacino alto.',
  nordic_curl: 'In ginocchio con le tibie a terra; fotogrammi: busto verticale / corpo dritto inclinato in avanti dalle ginocchia.',
}

export const POSE_RICHIESTE: string[] = [...new Set(ESERCIZI_CALI.map((e) => e.posa!))]

// ---------------------------------------------------------------------------
// Fonti (pagina Fonti)
// ---------------------------------------------------------------------------
export const FONTI_CALI: FonteCali[] = [
  { titolo: 'Progression models in resistance training for healthy adults (position stand)', autore: 'American College of Sports Medicine (ACSM)', anno: 2009, url: 'https://pubmed.ncbi.nlm.nih.gov/19204579/', nota: 'Sovraccarico progressivo, scelta di serie, ripetizioni e recuperi.' },
  { titolo: 'Essentials of Strength Training and Conditioning, 4a ed.', autore: 'NSCA – G. G. Haff, N. T. Triplett (a cura di)', anno: 2016, nota: 'Principi di programmazione, tecnica e sicurezza.' },
  { titolo: 'Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis', autore: 'B. J. Schoenfeld, D. Ogborn, J. W. Krieger', anno: 2017, nota: 'Volume settimanale per gruppo muscolare.' },
  { titolo: 'Effects of resistance training frequency on measures of muscle hypertrophy: a systematic review and meta-analysis', autore: 'B. J. Schoenfeld, D. Ogborn, J. W. Krieger', anno: 2016, nota: 'Frequenza settimanale (almeno 2 volte per gruppo).' },
  { titolo: 'Building the Gymnastic Body', autore: 'C. Sommer', anno: 2008, nota: 'Progressioni delle tenute statiche della ginnastica (planche, leve, verticale, L/V-sit).' },
  { titolo: 'Overcoming Gravity, 2a ed.', autore: 'S. Low', anno: 2016, nota: 'Scale di progressione delle skill a corpo libero e prevenzione degli infortuni a polso, gomito e spalla.' },
  { titolo: 'Prometheus – Atlante di anatomia: Anatomia generale e apparato locomotore', autore: 'M. Schünke, E. Schulte, U. Schumacher', anno: 2005, nota: 'Azioni articolari e muscolari (prima edizione tedesca; edizione italiana EdiSES).' },
  { titolo: 'WHO guidelines on physical activity and sedentary behaviour', autore: 'Organizzazione Mondiale della Sanità (OMS)', anno: 2020, url: 'https://www.who.int/publications/i/item/9789240015128', nota: 'Rafforzamento muscolare almeno 2 giorni a settimana.' },
]

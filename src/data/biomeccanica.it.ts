/**
 * Base di conoscenza biomeccanica (italiano).
 * Rielaborazione originale e applicata all'allenamento, studiata su:
 * Schünke, Schulte, Schumacher – Prometheus. Atlante di anatomia, vol. "Anatomia generale e
 * apparato locomotore" (ed. it. a cura di Gaudio), sul riassunto anatomico personale dell'utente
 * e, per la tecnica esecutiva, su NSCA – Essentials of Strength Training and Conditioning.
 * Nessun testo è riprodotto dalle fonti. Versione leggibile: docs/biomeccanica.md
 */
import type { Gruppo, Pattern } from '../types'

export interface MuscoloBio {
  nome: string
  azione: string
  articolazione: string
}

export interface GruppoBio {
  muscoli: MuscoloBio[]
  note: string
}

export interface PatternBio {
  articolazioni: string[]
  piano: string
  descrizione: string
  errori: string[]
  sicurezza: string[]
}

const GO = 'gleno-omerale (scapolo-omerale)'
const ST = 'scapolo-toracica'

export const BIO_GRUPPI: Record<Gruppo, GruppoBio> = {
  petto: {
    muscoli: [
      { nome: 'Grande pettorale', azione: "Adduzione e intrarotazione dell'omero; adduzione orizzontale (braccio portato avanti a 90° di abduzione); la parte clavicolare aiuta la flessione, la parte sternocostale l'estensione dalla flessione", articolazione: GO },
      { nome: 'Piccolo pettorale', azione: 'Abbassa e porta in avanti la scapola (antepulsione/tilt anteriore); inspiratorio accessorio', articolazione: ST },
      { nome: 'Dentato anteriore', azione: 'Abduce (protrae) la scapola e la ruota verso l’alto; la tiene aderente al torace', articolazione: ST },
      { nome: 'Deltoide, parte clavicolare (anteriore)', azione: "Sinergista: flessione e intrarotazione dell'omero", articolazione: GO },
      { nome: 'Tricipite brachiale', azione: 'Sinergista nelle spinte: estensione del gomito', articolazione: 'gomito (omero-ulnare)' },
    ],
    note: "Le fibre del grande pettorale si incrociano all'inserzione e si 'srotolano' con il braccio elevato: l'inclinazione della panca sposta l'enfasi (inclinata → parte clavicolare, declinata → parte sternocostale e addominale). Nelle spinte su panca tenere le scapole addotte e depresse: protegge la parte anteriore della capsula e la cuffia. Evitare discese oltre la linea del tronco con gomiti molto aperti (abduzione ~90° + extrarotazione sotto carico = stress anteriore sulla spalla); 45-70° di abduzione sono più tollerati.",
  },
  dorso: {
    muscoli: [
      { nome: 'Gran dorsale', azione: "Adduzione, estensione e intrarotazione dell'omero; con braccio fisso solleva il tronco (trazioni). Rende al massimo partendo da braccio elevato", articolazione: GO },
      { nome: 'Grande rotondo', azione: "Adduzione, estensione e intrarotazione dell'omero (collabora con il gran dorsale)", articolazione: GO },
      { nome: 'Trapezio, parte trasversa (media)', azione: 'Adduce (retrae) la scapola', articolazione: ST },
      { nome: 'Trapezio, parte ascendente (inferiore)', azione: 'Abbassa la scapola; con la parte discendente la ruota verso l’alto', articolazione: ST },
      { nome: 'Romboidi (grande e piccolo)', azione: 'Retraggono ed elevano la scapola, ruotandola verso il basso', articolazione: ST },
      { nome: 'Deltoide, parte spinale (posteriore)', azione: "Estensione, extrarotazione e abduzione orizzontale dell'omero", articolazione: GO },
      { nome: 'Bicipite brachiale e brachiale', azione: 'Sinergisti nelle tirate: flessione del gomito', articolazione: 'gomito' },
    ],
    note: "Pensare alla tirata come a un movimento in due tempi: prima la scapola (retrazione/depressione), poi l'omero. Il gran dorsale lavora soprattutto in estensione e adduzione dell'omero: tirare 'con i gomiti' verso le anche più che con le mani. Il trapezio medio-inferiore e i romboidi stabilizzano la scapola e bilanciano le spinte: un buon rapporto tirate/spinte (almeno 1:1) favorisce la salute della spalla.",
  },
  spalle: {
    muscoli: [
      { nome: 'Deltoide, parte clavicolare (anteriore)', azione: "Flessione, intrarotazione e (sotto i 60° circa) adduzione dell'omero", articolazione: GO },
      { nome: 'Deltoide, parte acromiale (laterale)', azione: "Abduzione dell'omero (motore principale)", articolazione: GO },
      { nome: 'Deltoide, parte spinale (posteriore)', azione: "Estensione ed extrarotazione dell'omero; abduzione orizzontale", articolazione: GO },
      { nome: 'Sovraspinato', azione: "Avvia l'abduzione e centra la testa omerale nella glena", articolazione: GO },
      { nome: 'Infraspinato e piccolo rotondo', azione: "Extrarotazione dell'omero; depressione/centraggio della testa omerale", articolazione: GO },
      { nome: 'Sottoscapolare', azione: "Intrarotazione dell'omero; stabilizzazione anteriore", articolazione: GO },
      { nome: 'Trapezio discendente + dentato anteriore', azione: 'Rotazione verso l’alto della scapola durante l’elevazione del braccio', articolazione: ST },
    ],
    note: "Ritmo scapolo-omerale circa 2:1: su 90° di abduzione, ~60° avvengono nella gleno-omerale e ~30° per rotazione della scapola. Oltre 80-90° l'omero deve extraruotare per far passare la grande tuberosità sotto l'arco coraco-acromiale: alzate laterali e lento sopra la testa vanno eseguiti con il braccio leggermente extraruotato (pollice non rivolto verso il basso) e nel piano della scapola (~30° avanti al piano frontale). La parte clavicolare e spinale del deltoide sotto i 60° di abduzione si oppongono all'alzata, sopra i 60° la aiutano. La cuffia dei rotatori è il primo stabilizzatore attivo: allenarla in extrarotazione con carichi leggeri.",
  },
  bicipiti: {
    muscoli: [
      { nome: 'Bicipite brachiale', azione: "Flessione del gomito e potente supinazione dell'avambraccio (massima a gomito flesso ~90°); debole flessione della spalla. Biarticolare", articolazione: 'gomito e radio-ulnare prossimale; gleno-omerale' },
      { nome: 'Brachiale', azione: 'Flessione del gomito, indipendente dalla posizione dell’avambraccio (flessore "puro")', articolazione: 'gomito (omero-ulnare)' },
      { nome: 'Brachioradiale', azione: 'Flessione del gomito, più efficace in semipronazione (presa neutra/a martello)', articolazione: 'gomito' },
    ],
    note: "Il bicipite supina e flette: la presa supina lo enfatizza, la presa a martello sposta il lavoro su brachiale e brachioradiale, la presa prona lo mette in svantaggio. Essendo biarticolare, con il braccio dietro al corpo (curl su panca inclinata) parte già allungato; con il braccio avanti (panca Scott) lavora più accorciato. Mantenere i gomiti fermi accanto al tronco per non trasformare il curl in una flessione di spalla.",
  },
  tricipiti: {
    muscoli: [
      { nome: 'Tricipite brachiale, capo lungo', azione: "Estensione del gomito; estensione e adduzione dell'omero (biarticolare)", articolazione: 'gomito e gleno-omerale' },
      { nome: 'Tricipite brachiale, capi laterale e mediale', azione: 'Estensione del gomito (monoarticolari)', articolazione: 'gomito (omero-ulnare)' },
      { nome: 'Anconeo', azione: 'Estensione del gomito; stabilizza l’articolazione', articolazione: 'gomito' },
    ],
    note: "Il capo lungo origina dalla scapola: si allunga con il braccio elevato sopra la testa (estensioni overhead, French press) ed è più accorciato con il braccio lungo il fianco (pushdown). Per un lavoro completo combinare posizioni diverse. Tenere il gomito stabile e non bloccare l'estensione in modo balistico.",
  },
  avambracci: {
    muscoli: [
      { nome: 'Flessori del carpo (radiale e ulnare) e palmare lungo', azione: 'Flessione palmare del polso; il radiale abduce, l’ulnare adduce la mano', articolazione: 'polso (radiocarpica e mediocarpica)' },
      { nome: 'Flessori superficiale e profondo delle dita', azione: 'Flessione delle dita (presa) e, secondariamente, del polso', articolazione: 'dita e polso' },
      { nome: 'Estensori radiali (lungo e breve) e ulnare del carpo', azione: 'Estensione dorsale del polso; stabilizzano il polso durante la presa', articolazione: 'polso' },
      { nome: 'Brachioradiale', azione: 'Flessione del gomito in semipronazione', articolazione: 'gomito' },
      { nome: 'Pronatore rotondo/quadrato e supinatore', azione: 'Pronazione e supinazione dell’avambraccio', articolazione: 'radio-ulnari prossimale e distale' },
    ],
    note: "La forza di presa dipende anche dagli estensori del polso, che tengono il polso leggermente esteso (posizione in cui i flessori delle dita esprimono più forza). Nei carichi pesanti mantenere il polso neutro, in linea con l'avambraccio. Flessori ed estensori originano da epitroclea ed epicondilo: volumi eccessivi di presa possono irritare queste inserzioni.",
  },
  addome: {
    muscoli: [
      { nome: "Retto dell'addome", azione: 'Flessione del tronco (avvicina torace e bacino, retroversione); aumenta la pressione addominale', articolazione: 'rachide toraco-lombare' },
      { nome: 'Obliquo esterno', azione: 'Flessione e inclinazione laterale del tronco; rotazione verso il lato opposto', articolazione: 'rachide toraco-lombare' },
      { nome: 'Obliquo interno', azione: 'Flessione e inclinazione laterale; rotazione verso lo stesso lato', articolazione: 'rachide toraco-lombare' },
      { nome: "Trasverso dell'addome", azione: 'Comprime l’addome ("corsetto"), aumenta la pressione intra-addominale e la rigidità del tronco', articolazione: 'parete addominale / stabilizzazione lombo-pelvica' },
      { nome: 'Ileopsoas (sinergista)', azione: "Flessione dell'anca; con femore fisso flette il bacino e il tronco (sit-up, leg raise)", articolazione: 'anca (coxo-femorale) e rachide lombare' },
    ],
    note: "La funzione principale degli addominali in palestra è anti-movimento: resistere a estensione (plank, rollout), inclinazione (side plank, trasporto monolaterale) e rotazione (Pallof press). Nei sit-up e leg raise gran parte del lavoro è dell'ileopsoas, che tira la colonna lombare in lordosi: se l'addome non mantiene la retroversione, la zona lombare va in sofferenza. Espirare durante la fase di sforzo e imparare il 'bracing' (contrazione a 360° del tronco).",
  },
  lombari: {
    muscoli: [
      { nome: 'Erettori della colonna (ileocostale, lunghissimo, spinale)', azione: 'Bilaterale: estensione del rachide; monolaterale: inclinazione laterale. In palestra lavorano soprattutto in isometria per mantenere il rachide neutro', articolazione: 'rachide (articolazioni intervertebrali e zigoapofisarie)' },
      { nome: 'Multifido', azione: 'Estensione e stabilizzazione segmentale; rotazione verso il lato opposto', articolazione: 'rachide lombare' },
      { nome: 'Quadrato dei lombi', azione: 'Inclinazione laterale del tronco e del bacino; stabilizza lateralmente la colonna lombare', articolazione: 'rachide lombare e bacino' },
      { nome: 'Grande gluteo e ischiocrurali (sinergisti)', azione: "Estensione dell'anca: sono i veri motori di stacchi e hyperextension", articolazione: 'anca' },
    ],
    note: "Neutralità del rachide: sotto carico mantenere le curve fisiologiche (lordosi lombare moderata). Il rachide lombare ha poca rotazione (~5° per lato in tutto il tratto lombare) ed è orientato alla flesso-estensione: evitare flessione + rotazione sotto carico, che sollecitano i dischi. Il movimento deve avvenire nell'anca, non nella zona lombare. La flessione massima del rachide a carico elevato (schiena 'a gatto') è la principale fonte di rischio negli stacchi.",
  },
  glutei: {
    muscoli: [
      { nome: 'Grande gluteo', azione: "Estensione ed extrarotazione dell'anca; estende il bacino (raddrizzamento del tronco); le fibre superiori aiutano l'abduzione", articolazione: 'anca (coxo-femorale)' },
      { nome: 'Medio gluteo', azione: "Abduzione dell'anca; fibre anteriori intrarotazione, posteriori extrarotazione; stabilizza il bacino in appoggio monopodalico", articolazione: 'anca' },
      { nome: 'Piccolo gluteo', azione: "Abduzione e intrarotazione dell'anca; stabilizzazione del bacino", articolazione: 'anca' },
      { nome: 'Ischiocrurali (sinergisti)', azione: "Estensione dell'anca", articolazione: 'anca' },
    ],
    note: "Il grande gluteo è massimamente impegnato nelle estensioni d'anca da posizione flessa (squat profondo, hip thrust, stacco). Il medio gluteo controlla il ginocchio sul piano frontale: se è debole il bacino cade dal lato opposto (segno di Trendelenburg) e il ginocchio tende a collassare verso l'interno negli affondi e negli squat monopodalici.",
  },
  quadricipiti: {
    muscoli: [
      { nome: 'Retto femorale', azione: "Estensione del ginocchio e flessione dell'anca (biarticolare)", articolazione: 'ginocchio (femoro-tibiale) e anca' },
      { nome: 'Vasto laterale, mediale e intermedio', azione: 'Estensione del ginocchio (monoarticolari); il vasto mediale contribuisce alla stabilità della rotula', articolazione: 'ginocchio (femoro-tibiale e femoro-rotulea)' },
      { nome: 'Sartorio', azione: "Flessione, abduzione ed extrarotazione dell'anca; flessione del ginocchio", articolazione: 'anca e ginocchio' },
    ],
    note: "La rotula è un osso sesamoide che aumenta il braccio di leva del quadricipite. Il retto femorale, biarticolare, lavora poco nello squat profondo (si accorcia al ginocchio mentre si allunga all'anca) ed è più impegnato in leg extension e movimenti con anca estesa. Più il ginocchio avanza oltre la punta del piede, maggiore è il momento sul ginocchio: non è vietato, ma va dosato secondo tolleranza.",
  },
  femorali: {
    muscoli: [
      { nome: 'Bicipite femorale, capo lungo', azione: "Estensione dell'anca; flessione ed extrarotazione del ginocchio (biarticolare)", articolazione: 'anca e ginocchio' },
      { nome: 'Bicipite femorale, capo breve', azione: 'Flessione ed extrarotazione del ginocchio (monoarticolare: non agisce sull’anca)', articolazione: 'ginocchio' },
      { nome: 'Semitendinoso', azione: "Estensione dell'anca; flessione e intrarotazione del ginocchio", articolazione: 'anca e ginocchio' },
      { nome: 'Semimembranoso', azione: "Estensione dell'anca; flessione e intrarotazione del ginocchio", articolazione: 'anca e ginocchio' },
      { nome: 'Grande adduttore, parte ischiatica (sinergista)', azione: "Estensione e intrarotazione dell'anca", articolazione: 'anca' },
      { nome: 'Gastrocnemio (sinergista)', azione: 'Collabora alla flessione del ginocchio', articolazione: 'ginocchio' },
    ],
    note: "Gli ischiocrurali sono biarticolari: lavorano all'anca negli hinge (stacco rumeno, good morning) e al ginocchio nei leg curl; servono entrambi. Allenarli in allungamento (eccentrico negli hinge, Nordic curl) protegge dagli stiramenti tipici dello sprint. Nel leg curl sdraiato (anca estesa) gli ischiocrurali si accorciano su entrambe le articolazioni e si avvicinano all'insufficienza attiva; nel leg curl da seduto l'anca flessa li mantiene allungati, condizione favorevole allo stimolo ipertrofico.",
  },
  polpacci: {
    muscoli: [
      { nome: 'Gastrocnemio (gemelli mediale e laterale)', azione: 'Flessione plantare della caviglia; contribuisce alla flessione del ginocchio (biarticolare)', articolazione: 'caviglia (talo-crurale) e ginocchio' },
      { nome: 'Soleo', azione: 'Flessione plantare (monoarticolare, muscolo posturale)', articolazione: 'caviglia (talo-crurale)' },
      { nome: 'Tibiale posteriore e peronei', azione: 'Flessione plantare accessoria; inversione (tibiale posteriore) ed eversione (peronei); sostegno degli archi plantari', articolazione: 'caviglia e sotto-astragalica' },
      { nome: 'Tibiale anteriore (antagonista)', azione: 'Flessione dorsale e inversione del piede', articolazione: 'caviglia e sotto-astragalica' },
    ],
    note: "Il gastrocnemio attraversa il ginocchio: si allena meglio a ginocchio esteso (calf in piedi). A ginocchio flesso (calf da seduto) il gastrocnemio è accorciato e il lavoro passa soprattutto al soleo. Usare l'intera escursione (allungamento completo in basso, pausa) e non rimbalzare. Una buona flessione dorsale (20-30°) è necessaria per squat profondi e affondi.",
  },
  adduttori: {
    muscoli: [
      { nome: 'Grande adduttore', azione: "Adduzione dell'anca; la parte ischiatica estende e intraruota l'anca", articolazione: 'anca (coxo-femorale)' },
      { nome: 'Adduttore lungo e breve', azione: "Adduzione dell'anca; aiutano la flessione fino a ~70° e l'estensione oltre ~80° di flessione", articolazione: 'anca' },
      { nome: 'Pettineo', azione: "Adduzione e flessione dell'anca", articolazione: 'anca' },
      { nome: 'Gracile', azione: "Adduzione dell'anca; flessione e intrarotazione del ginocchio (biarticolare, zampa d'oca)", articolazione: 'anca e ginocchio' },
    ],
    note: "Gli adduttori sono molto attivi nello squat profondo e a gambe larghe (sumo): il grande adduttore è un potente estensore d'anca dalla posizione flessa. La loro funzione cambia con l'angolo dell'anca. Riscaldarli con gradualità: gli stiramenti inguinali sono frequenti nei cambi di direzione e negli allungamenti balistici.",
  },
  abduttori: {
    muscoli: [
      { nome: 'Medio gluteo', azione: "Abduzione dell'anca; stabilizza il bacino in appoggio su una gamba", articolazione: 'anca (coxo-femorale)' },
      { nome: 'Piccolo gluteo', azione: "Abduzione e intrarotazione dell'anca", articolazione: 'anca' },
      { nome: 'Tensore della fascia lata', azione: "Abduzione, flessione e intrarotazione dell'anca; tende la fascia lata e stabilizza il ginocchio lateralmente", articolazione: 'anca e (tramite il tratto ileotibiale) ginocchio' },
      { nome: 'Piriforme', azione: "Extrarotazione e abduzione dell'anca (con anca estesa)", articolazione: 'anca' },
    ],
    note: "Gli abduttori lavorano soprattutto in isometria per tenere il bacino orizzontale quando si è in appoggio su una gamba (camminata, corsa, affondi). Negli esercizi di abduzione non compensare inclinando il tronco o ruotando il bacino all'indietro: il movimento deve avvenire nell'anca, con escursione limitata (30-45°).",
  },
  collo: {
    muscoli: [
      { nome: 'Sternocleidomastoideo', azione: 'Monolaterale: inclinazione omolaterale e rotazione controlaterale della testa; bilaterale: porta la testa in avanti ed estende la testa sull’atlante; inspiratorio accessorio', articolazione: 'rachide cervicale e atlanto-occipitale' },
      { nome: 'Scaleni', azione: 'Inclinazione laterale del rachide cervicale; elevano le prime coste', articolazione: 'rachide cervicale' },
      { nome: 'Splenio della testa e del collo', azione: 'Estensione del rachide cervicale e della testa; rotazione omolaterale', articolazione: 'rachide cervicale' },
      { nome: 'Trapezio, parte discendente', azione: 'Eleva la scapola; estende la testa e la ruota verso il lato opposto', articolazione: 'scapolo-toracica e rachide cervicale' },
      { nome: 'Lungo del collo e lungo della testa', azione: 'Flessione profonda del rachide cervicale e della testa (stabilizzatori anteriori)', articolazione: 'rachide cervicale' },
    ],
    note: "Il rachide cervicale è il tratto più mobile (circa metà della rotazione avviene tra atlante ed epistrofeo). Allenare il collo con carichi bassi, movimenti lenti e controllati, senza rimbalzi. Negli esercizi generali tenere la testa in linea con il tronco (sguardo leggermente in basso negli hinge), evitando di iperestendere il collo.",
  },
  cardio: {
    muscoli: [
      { nome: 'Cuore (miocardio)', azione: 'Aumenta frequenza e gittata per portare ossigeno ai muscoli; con l’allenamento aerobico migliora la gittata sistolica', articolazione: 'nessuna (apparato cardiovascolare)' },
      { nome: 'Diaframma e intercostali', azione: 'Muscoli della respirazione: il diaframma è il principale inspiratorio; gli intercostali esterni elevano, gli interni abbassano le coste', articolazione: 'articolazioni costo-vertebrali (gabbia toracica)' },
      { nome: 'Grandi muscoli degli arti inferiori (quadricipite, glutei, ischiocrurali, tricipite della sura)', azione: 'Generano la propulsione in corsa, bici, step e vogatore', articolazione: 'anca, ginocchio, caviglia' },
    ],
    note: "Nel lavoro cardio il fattore limitante è l'apparato cardiorespiratorio, non un singolo muscolo. Scegliere mezzi a basso impatto (bici, ellittica, vogatore) in caso di problemi articolari. Mantenere la postura anche quando subentra la fatica: nel vogatore spingere prima con le gambe, poi estendere l'anca e solo alla fine tirare con le braccia.",
  },
  mobilita: {
    muscoli: [],
    note: "Principi di allungamento: la mobilità articolare dipende da forma delle superfici articolari, capsula e legamenti e dall'estensibilità dei muscoli. La sedentarietà prolungata può ridurre l'estensione d'anca: allungare con regolarità i flessori dell'anca (ileopsoas, retto femorale). Usare mobilità dinamica prima dell'allenamento e allungamento statico (20-60 s, senza dolore) a fine seduta. I muscoli biarticolari (retto femorale, ischiocrurali, gastrocnemio) si allungano completamente solo agendo su entrambe le articolazioni. Respirare lentamente ed evitare molleggi.",
  },
}

export const BIO_PATTERN: Record<Pattern, PatternBio> = {
  spinta_orizzontale: {
    articolazioni: ['spalla (gleno-omerale): adduzione orizzontale e flessione', 'gomito: estensione', 'scapola: retrazione stabile (panca) o protrazione (piegamenti)'],
    piano: 'trasversale (sagittale nelle spinte a gomiti stretti)',
    descrizione: "Spingere un carico lontano dal petto, perpendicolare al tronco (panca piana, piegamenti, chest press). Agonista il grande pettorale; sinergisti deltoide anteriore e tricipite; stabilizzatori cuffia dei rotatori, dentato anteriore, trapezio medio-inferiore e romboidi che tengono la scapola ferma. Nei piegamenti il dentato anteriore lavora di più perché la scapola è libera di protrarsi.",
    errori: ['Gomiti a 90° dal tronco (stress anteriore sulla spalla)', 'Scapole che si sollevano e si protraggono sotto il bilanciere', 'Glutei che si staccano dalla panca o lordosi esasperata', 'Rimbalzare il bilanciere sul petto', 'Polsi piegati all’indietro'],
    sicurezza: ['Gomiti a 45-70° dal tronco', 'Scapole addotte e depresse, piedi saldi a terra', 'Polso neutro sopra il gomito', 'Usare sempre un assistente o le sicure con carichi elevati', 'Fermarsi senza dolore anteriore di spalla'],
  },
  spinta_verticale: {
    articolazioni: ['spalla (gleno-omerale): flessione/abduzione', 'scapola: rotazione verso l’alto ed elevazione', 'gomito: estensione'],
    piano: 'sagittale / frontale (piano della scapola)',
    descrizione: "Spingere il carico sopra la testa (lento avanti, military press, shoulder press). Agonista il deltoide (parti clavicolare e acromiale); sinergisti tricipite, trapezio (discendente e ascendente) e dentato anteriore, che ruotano la scapola verso l'alto secondo il ritmo scapolo-omerale; il tronco (addome, glutei) stabilizza per evitare l'iperlordosi.",
    errori: ['Inarcare la zona lombare per compensare la scarsa mobilità di spalla', 'Spingere il bilanciere in avanti invece che in verticale', 'Lento dietro la nuca con mobilità insufficiente', 'Scrollare le spalle verso le orecchie in modo eccessivo'],
    sicurezza: ['Glutei e addome contratti, costole "chiuse"', 'Testa che arretra per far passare il bilanciere e poi rientra sotto il carico', 'Verificare prima la flessione di spalla (braccio vicino all’orecchio senza inarcare)', 'Preferire il davanti alla nuca'],
  },
  tirata_orizzontale: {
    articolazioni: ['spalla (gleno-omerale): estensione (o abduzione orizzontale con gomiti larghi)', 'scapola: retrazione', 'gomito: flessione'],
    piano: 'sagittale (trasversale con gomiti larghi)',
    descrizione: "Tirare un carico verso il tronco (rematore con bilanciere o manubrio, pulley basso, rematore ai cavi). Agonisti gran dorsale, trapezio medio, romboidi e deltoide posteriore; sinergisti bicipite, brachiale e brachioradiale. Nei rematori a busto flesso erettori, glutei e ischiocrurali lavorano in isometria per tenere il tronco fermo.",
    errori: ['Usare lo slancio del tronco (cheating)', 'Schiena arrotondata nel rematore a busto flesso', 'Tirare solo con le braccia senza retrarre le scapole', 'Spalle che ruotano in avanti a fine movimento'],
    sicurezza: ['Rachide neutro e anca flessa nel rematore libero', 'Prima retrarre la scapola, poi flettere il gomito', 'Tirare verso l’ombelico/anche per il gran dorsale, verso il petto per il dorso alto', 'Controllare la fase eccentrica'],
  },
  tirata_verticale: {
    articolazioni: ['spalla (gleno-omerale): adduzione (presa larga) o estensione (presa stretta/supina)', 'scapola: depressione e rotazione verso il basso', 'gomito: flessione'],
    piano: 'frontale (presa larga) / sagittale (presa stretta)',
    descrizione: "Tirare dall'alto verso il basso o portare il corpo verso la sbarra (trazioni, lat machine). Agonisti gran dorsale e grande rotondo; sinergisti bicipite, brachiale, trapezio ascendente, romboidi e pettorale (parte sternocostale). Il gran dorsale esprime più forza partendo dal braccio elevato: iniziare il movimento abbassando le scapole.",
    errori: ['Tirare dietro la nuca', 'Dondolare o inarcare troppo il tronco', 'Escursione parziale senza allungare in alto', 'Spalle che salgono verso le orecchie a inizio trazione'],
    sicurezza: ['Tirare davanti, verso la parte alta del petto', 'Avviare con la depressione delle scapole', 'Scendere controllati fino a braccia quasi distese senza "appendersi" passivamente di colpo', 'Usare elastici o la macchina assistita se non si completano ripetizioni pulite'],
  },
  squat: {
    articolazioni: ['anca: flessione/estensione', 'ginocchio: flessione/estensione', 'caviglia: flessione dorsale/plantare', 'rachide: stabilizzazione in posizione neutra'],
    piano: 'sagittale',
    descrizione: "Accosciata con entrambi i piedi a terra, anca e ginocchio che si piegano insieme (squat con bilanciere, goblet, pressa). Agonisti quadricipite (estensione del ginocchio), grande gluteo e grande adduttore (estensione dell'anca); sinergisti ischiocrurali e soleo; stabilizzatori erettori, addominali e medio gluteo, che controlla l'allineamento del ginocchio. La profondità dipende soprattutto dalla flessione d'anca e dalla flessione dorsale di caviglia.",
    errori: ['Ginocchia che collassano verso l’interno (valgo dinamico)', 'Talloni che si sollevano', 'Arrotondamento lombare in fondo al movimento ("butt wink") con carico', 'Busto che crolla in avanti e anche che salgono prima delle spalle', 'Scendere oltre la profondità che si controlla'],
    sicurezza: ['Ginocchia nella direzione delle punte dei piedi', 'Peso su tutto il piede, talloni a terra', 'Bracing addominale prima di scendere', 'Profondità limitata a quella in cui il rachide resta neutro', 'Sicure del rack regolate all’altezza giusta'],
  },
  hinge: {
    articolazioni: ['anca: flessione/estensione (movimento principale)', 'ginocchio: lieve flessione, quasi fisso', 'rachide: isometria in posizione neutra'],
    piano: 'sagittale',
    descrizione: "Cerniera d'anca: il busto si inclina portando indietro il bacino con ginocchia poco flesse (stacco, stacco rumeno, good morning, hip thrust, kettlebell swing). Agonisti grande gluteo e ischiocrurali (capi biarticolari) con la parte ischiatica del grande adduttore; gli erettori della colonna lavorano in isometria per tenere la schiena neutra; dorsali e trapezi tengono il carico vicino al corpo.",
    errori: ['Flettere la schiena invece dell’anca', 'Carico lontano dalle gambe', 'Trasformare il movimento in uno squat piegando troppo le ginocchia', 'Iperestendere la zona lombare in chiusura', 'Strattonare il bilanciere da terra'],
    sicurezza: ['Bilanciere a contatto con le gambe per tutto il movimento', 'Scendere solo finché la schiena resta neutra (spesso a metà tibia nel rumeno)', 'Chiudere con i glutei, non inarcando la schiena', 'Sguardo leggermente in basso, collo in linea', 'Mettere "in tensione" il bilanciere prima di staccarlo'],
  },
  affondo: {
    articolazioni: ['anca: flessione/estensione (e controllo di abduzione/rotazione)', 'ginocchio: flessione/estensione', 'caviglia: flessione dorsale'],
    piano: 'sagittale con forte richiesta di stabilità frontale',
    descrizione: "Movimento con gambe divise o su una gamba sola (affondi, split squat, bulgaro, step-up). Agonisti quadricipite e grande gluteo della gamba anteriore; stabilizzatori medio e piccolo gluteo, adduttori e muscoli del piede, che tengono bacino e ginocchio allineati. Nella gamba posteriore l'ileopsoas e il retto femorale vengono allungati.",
    errori: ['Ginocchio anteriore che cade verso l’interno', 'Bacino che si inclina o ruota', 'Passo troppo corto o con piedi sulla stessa linea (base instabile)', 'Spinta dalla gamba posteriore invece che dall’anteriore'],
    sicurezza: ['Piedi alla larghezza delle anche, come su due binari', 'Ginocchio anteriore sopra il piede', 'Tronco eretto e addome attivo', 'Iniziare a corpo libero o con appoggio per l’equilibrio'],
  },
  core: {
    articolazioni: ['rachide: isometria (anti-estensione, anti-flessione laterale, anti-rotazione) o flessione/rotazione controllata', 'bacino: controllo dell’antiversione/retroversione', 'anca: flessione nei leg raise'],
    piano: 'multiplanare',
    descrizione: "Esercizi per il tronco: plank, side plank, dead bug, Pallof press, rollout, crunch, leg raise. Agonisti retto dell'addome, obliqui e trasverso; stabilizzatori multifido, quadrato dei lombi, glutei e diaframma. Il tronco funziona come un cilindro rigido che trasmette la forza tra arti inferiori e superiori.",
    errori: ['Zona lombare che si inarca nel plank o nel rollout', 'Trattenere il respiro a lungo', 'Tirare la testa con le mani nei crunch', 'Leg raise con lordosi: lavora solo l’ileopsoas'],
    sicurezza: ['Bacino in leggera retroversione e costole basse', 'Respirare mantenendo la contrazione (bracing)', 'Privilegiare la qualità: interrompere la serie quando la posizione cede', 'Progredire per durata e leva prima che per carico'],
  },
  isolamento: {
    articolazioni: ['una sola articolazione principale (es. gomito nel curl, spalla nelle alzate laterali, ginocchio nella leg extension)'],
    piano: "variabile secondo l'esercizio",
    descrizione: "Esercizi monoarticolari che concentrano il lavoro su un muscolo o gruppo (curl, French press, alzate, leg extension, leg curl, calf). L'agonista è il muscolo che compie l'azione sull'articolazione allenata; il resto del corpo deve restare fermo e funge da stabilizzatore. Il braccio di leva del carico cambia durante l'escursione: il punto più duro è dove il carico è più lontano dall'articolazione.",
    errori: ['Usare lo slancio o muovere altre articolazioni', 'Escursione parziale', 'Carichi eccessivi che spostano lo stress sui tendini', 'Fase eccentrica non controllata'],
    sicurezza: ['Carico moderato, 8-15 ripetizioni', 'Escursione completa ma senza dolore', 'Movimento lento soprattutto in discesa', 'Allineare l’asse dell’articolazione con il perno della macchina'],
  },
  pliometria: {
    articolazioni: ['anca: estensione esplosiva', 'ginocchio: estensione esplosiva', 'caviglia: flessione plantare esplosiva', 'in atterraggio: flessione controllata delle stesse articolazioni'],
    piano: 'sagittale (frontale nei balzi laterali)',
    descrizione: "Salti e balzi che sfruttano il ciclo allungamento-accorciamento: una rapida fase eccentrica di atterraggio seguita subito dalla spinta concentrica (box jump, salti, lanci con palla medica). Agonisti grande gluteo, quadricipite e tricipite della sura con il tendine d'Achille che restituisce energia elastica; stabilizzatori medio gluteo e muscoli del piede per l'allineamento in atterraggio.",
    errori: ['Atterrare rigidi o sui talloni', 'Ginocchia che collassano verso l’interno in atterraggio', 'Troppi contatti o esecuzione in stato di fatica', 'Altezza del box eccessiva'],
    sicurezza: ['Imparare prima l’atterraggio morbido (avampiede, ginocchia e anche flesse)', 'Volume basso (es. 40-100 contatti a seduta) e recupero completo', 'Superficie non scivolosa e ammortizzata', 'Sconsigliata con dolori a ginocchio, caviglia o tendini'],
  },
  olimpico: {
    articolazioni: ['anca, ginocchio e caviglia: tripla estensione esplosiva', 'spalla: elevazione e rotazione per la ricezione', 'gomito e polso: flessione/estensione nella ricezione', 'rachide: neutralità'],
    piano: 'sagittale',
    descrizione: "Movimenti esplosivi di sollevamento pesi (girata, strappo e varianti, high pull). La potenza nasce dalla tripla estensione di anca, ginocchio e caviglia (grande gluteo, quadricipite, ischiocrurali, tricipite della sura); trapezio e deltoidi guidano il bilanciere vicino al corpo; nella ricezione si lavora come in uno squat frontale o overhead. Richiedono tecnica, mobilità di spalla, polso e caviglia.",
    errori: ['Tirare con le braccia prima della tripla estensione', 'Bilanciere che si allontana dal corpo', 'Ricezione con schiena flessa o gomiti bassi', 'Carichi alti con tecnica non consolidata'],
    sicurezza: ['Imparare la tecnica con bastone o bilanciere scarico, meglio con un istruttore', 'Rachide neutro dalla partenza', 'Poche ripetizioni (1-5) e recupero ampio', 'Usare dischi in gomma e spazio libero intorno per poter abbandonare il carico'],
  },
  trasporto: {
    articolazioni: ['rachide: isometria (anti-flessione laterale e anti-rotazione)', 'spalla e scapola: stabilizzazione (depressione/retrazione)', 'mano e polso: presa isometrica', 'anca, ginocchio, caviglia: deambulazione'],
    piano: 'frontale (stabilità) durante locomozione sagittale',
    descrizione: "Camminare con carichi in mano, sopra la testa o davanti al petto (farmer walk, suitcase carry, carry overhead). Lavorano in isometria flessori delle dita, trapezi, quadrato dei lombi e obliqui; il medio gluteo stabilizza il bacino a ogni passo. Nella versione monolaterale gli addominali del lato opposto impediscono l'inclinazione laterale.",
    errori: ['Inclinarsi verso il lato del carico', 'Spalle tirate in avanti o elevate', 'Passi lunghi e instabili', 'Perdere la presa a fine serie e lasciar cadere il carico male'],
    sicurezza: ['Tronco eretto e addome attivo', 'Passi corti e controllati', 'Sollevare e appoggiare i carichi con tecnica di stacco', 'Percorso libero da ostacoli'],
  },
  cardio: {
    articolazioni: ['anca, ginocchio e caviglia: flesso-estensione ciclica', 'spalla e gomito: movimenti ciclici (vogatore, ellittica)'],
    piano: 'sagittale',
    descrizione: "Attività cicliche e prolungate (corsa, bici, ellittica, vogatore, corda) per migliorare la capacità aerobica. I motori principali sono i grandi muscoli degli arti inferiori; cuore, diaframma e muscoli respiratori sostengono lo sforzo. Il controllo posturale del tronco resta importante quando subentra la fatica.",
    errori: ['Intensità troppo alta fin dall’inizio', 'Postura che cede con la fatica (schiena curva su bici o vogatore)', 'Aumentare il volume troppo rapidamente', 'Ignorare dolori articolari ricorrenti'],
    sicurezza: ['Riscaldamento progressivo di 5-10 minuti', 'Aumentare il volume settimanale con gradualità (circa 10%)', 'Usare mezzi a basso impatto con problemi a ginocchia o caviglie', 'Idratarsi e controllare l’intensità (parlare a frasi brevi)'],
  },
  mobilita: {
    articolazioni: ['tutte le articolazioni coinvolte, secondo l’esercizio (anca, spalla, rachide toracico, caviglia in particolare)'],
    piano: 'multiplanare',
    descrizione: "Esercizi per mantenere o aumentare l'ampiezza di movimento: mobilità dinamica, allungamenti statici, foam roller. Il muscolo allungato è l'antagonista del movimento eseguito; i muscoli biarticolari richiedono di posizionare entrambe le articolazioni. L'obiettivo è raggiungere le ampiezze necessarie agli esercizi (es. flessione dorsale di caviglia per lo squat, flessione di spalla per lo slancio sopra la testa).",
    errori: ['Molleggiare o forzare oltre il dolore', 'Compensare con altre articolazioni (es. lordosi lombare allungando i flessori d’anca)', 'Allungamenti statici lunghi subito prima di sforzi massimali', 'Trattenere il respiro'],
    sicurezza: ['Tensione tollerabile, mai dolore acuto', 'Mobilità dinamica prima, statica dopo l’allenamento', 'Tenere le posizioni statiche 20-60 secondi respirando lentamente', 'Rispettare limiti articolari legati a infortuni o protesi'],
  },
}

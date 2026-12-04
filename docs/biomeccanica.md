# Biomeccanica applicata all'allenamento

> **Nota:** questo documento è una **rielaborazione personale e applicata all'allenamento**, scritta con parole proprie. È stata studiata sull'atlante Prometheus (vol. *Anatomia generale e apparato locomotore*) e sul riassunto anatomico personale dell'utente, integrando le indicazioni tecniche NSCA. Non riproduce testo delle fonti e non sostituisce il parere di un medico o di un fisioterapista. Le ampiezze articolari sono valori medi indicativi: la variabilità individuale è ampia.
>
> La stessa base di conoscenza, in forma strutturata, è in `src/data/biomeccanica.it.ts` (`BIO_GRUPPI`, `BIO_PATTERN`).

## 1. Concetti di base

### 1.1 Piani e assi di movimento

Il riferimento è la **posizione neutro-zero** (in piedi, braccia lungo i fianchi, palmi in avanti, piedi paralleli): da lì si misurano tutti i movimenti (metodo neutro-zero).

| Piano | Divide il corpo in | Asse di rotazione (perpendicolare al piano) | Movimenti tipici | Esempi in palestra |
|---|---|---|---|---|
| Sagittale | destra / sinistra | trasversale (latero-laterale) | flessione, estensione, flessione dorsale/plantare | squat, stacco, curl, lento avanti |
| Frontale (coronale) | avanti / dietro | sagittale (antero-posteriore) | abduzione, adduzione, inclinazione laterale, inversione/eversione | alzate laterali, trazioni a presa larga, side plank |
| Trasversale (orizzontale) | sopra / sotto | longitudinale (verticale) | intra/extrarotazione, rotazione del tronco, pronazione/supinazione, adduzione/abduzione orizzontale | panca, croci, Pallof press, rotazioni esterne |

Un movimento reale avviene spesso su più piani (**multiplanare**). Ogni articolazione si muove solo attorno agli assi permessi dalla sua forma.

### 1.2 Tipi di articolazione

Le articolazioni mobili (**diartrosi**) hanno capsula, cavità e liquido sinoviale; la loro forma decide quanti assi (gradi di libertà) hanno:

| Tipo | Assi | Esempi | Conseguenza pratica |
|---|---|---|---|
| Enartrosi (sferica) | 3 | spalla, anca | massima libertà, ma serve controllo muscolare (cuffia dei rotatori, glutei) |
| Condiloartrosi (ellissoidale) | 2 | polso (radiocarpica), metacarpo-falangee | flesso-estensione e inclinazioni, niente rotazione propria |
| A sella | 2 | carpo-metacarpica del pollice, sterno-clavicolare | grande mobilità della presa |
| Ginglimo angolare (troclea) | 1 trasversale | gomito (omero-ulnare), caviglia (talo-crurale), interfalangee | si muove solo in flesso-estensione: le torsioni vanno evitate |
| Trocoide (ginglimo laterale) | 1 longitudinale | radio-ulnari, atlanto-epistrofica | pronazione/supinazione, rotazione della testa |
| Bicondilare (trocoginglimo) | flesso-estensione + rotazione a ginocchio flesso | ginocchio | in estensione i legamenti collaterali sono tesi e la rotazione è quasi nulla; da flesso le torsioni sotto carico sollecitano menischi e crociati |
| Artrodia (piana) | scivolamento | faccette vertebrali, acromio-claveare | piccoli movimenti che si sommano lungo la colonna |
| Anfiartrosi | mobilità minima | sacroiliaca | stabilità |

Le **sinartrosi** (sindesmosi, sincondrosi, sinfisi come i dischi intervertebrali) uniscono le ossa senza cavità articolare.

### 1.3 Tipi di contrazione

- **Concentrica**: il muscolo si accorcia mentre vince il carico (fase di salita dello squat, di trazione del curl).
- **Eccentrica**: il muscolo si allunga mentre frena il carico (discesa). Si esprime più forza che in concentrica, produce più indolenzimento ed è molto efficace per tendini e prevenzione degli stiramenti; va controllata.
- **Isometrica**: tensione senza variazione di lunghezza (plank, tenuta del tronco nello stacco, presa nel farmer walk).

### 1.4 Ruoli dei muscoli

- **Agonista** (motore primario): produce il movimento (quadricipite nell'estensione del ginocchio).
- **Antagonista**: compie l'azione opposta; si allunga in modo controllato e frena il movimento (ischiocrurali durante l'estensione del ginocchio).
- **Sinergista**: aiuta l'agonista o ne corregge la direzione (tricipite nella panca).
- **Stabilizzatore (fissatore)**: tiene fermo un segmento perché l'agonista lavori su una base solida (cuffia dei rotatori sulla testa omerale, addominali sul rachide).

Il ruolo dipende dalla posizione: per esempio le parti anteriore e posteriore del deltoide frenano l'abduzione sotto i 60° circa e la aiutano sopra; gli adduttori lungo e breve aiutano la flessione dell'anca fino a circa 70° e l'estensione oltre circa 80°.

**Muscoli biarticolari** (retto femorale, ischiocrurali, gastrocnemio, bicipite brachiale, capo lungo del tricipite) attraversano due articolazioni: la loro lunghezza dipende da entrambe. Se sono accorciati su entrambe perdono forza (**insufficienza attiva**: es. ischiocrurali con anca estesa e ginocchio molto flesso); se sono allungati su entrambe limitano il movimento (**insufficienza passiva**: es. toccarsi le punte a ginocchia tese).

### 1.5 Leve e momenti

Un'articolazione funziona come una leva: il centro di rotazione è il fulcro, il muscolo applica una forza con un **braccio di forza** (distanza perpendicolare tra linea d'azione del tendine e centro articolare), il carico agisce con il suo **braccio di carico** (distanza perpendicolare tra la linea del peso e il centro articolare). L'effetto di rotazione è il **momento** = forza × braccio. C'è equilibrio quando forza × braccio di forza = carico × braccio di carico.

- Nel gomito muscolo e carico stanno dallo stesso lato del fulcro (**leva a un braccio**); il braccio di forza è corto, quindi il bicipite deve produrre forze molto superiori al peso del manubrio, in cambio di velocità ed escursione.
- Nell'anca in appoggio monopodalico il peso del corpo sta da un lato e i glutei medio e piccolo dall'altro (**leva a due bracci**): per questo il medio gluteo è decisivo per tenere il bacino orizzontale.
- Ossa sesamoidi come la **rotula** allontanano il tendine dal centro articolare e aumentano il braccio di forza del quadricipite.
- In pratica: più il carico è lontano da un'articolazione, maggiore è il momento che quell'articolazione deve sostenere. Nello stacco il bilanciere vicino alle gambe riduce il momento sulla zona lombare; nello squat un busto più inclinato sposta il lavoro verso anca e schiena, ginocchia più avanzate lo spostano verso il ginocchio. Nelle alzate laterali il punto più duro è a braccio orizzontale, dove il braccio di leva del manubrio è massimo.

## 2. Gruppi muscolari

### Petto

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Grande pettorale | Adduzione e intrarotazione dell'omero; adduzione orizzontale (braccio portato avanti a 90° di abduzione); la parte clavicolare aiuta la flessione, la parte sternocostale l'estensione dalla flessione | gleno-omerale (scapolo-omerale) |
| Piccolo pettorale | Abbassa e porta in avanti la scapola (antepulsione/tilt anteriore); inspiratorio accessorio | scapolo-toracica |
| Dentato anteriore | Abduce (protrae) la scapola e la ruota verso l’alto; la tiene aderente al torace | scapolo-toracica |
| Deltoide, parte clavicolare (anteriore) | Sinergista: flessione e intrarotazione dell'omero | gleno-omerale (scapolo-omerale) |
| Tricipite brachiale | Sinergista nelle spinte: estensione del gomito | gomito (omero-ulnare) |

**Note pratiche.** Le fibre del grande pettorale si incrociano all'inserzione e si 'srotolano' con il braccio elevato: l'inclinazione della panca sposta l'enfasi (inclinata → parte clavicolare, declinata → parte sternocostale e addominale). Nelle spinte su panca tenere le scapole addotte e depresse: protegge la parte anteriore della capsula e la cuffia. Evitare discese oltre la linea del tronco con gomiti molto aperti (abduzione ~90° + extrarotazione sotto carico = stress anteriore sulla spalla); 45-70° di abduzione sono più tollerati.

### Dorso

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Gran dorsale | Adduzione, estensione e intrarotazione dell'omero; con braccio fisso solleva il tronco (trazioni). Rende al massimo partendo da braccio elevato | gleno-omerale (scapolo-omerale) |
| Grande rotondo | Adduzione, estensione e intrarotazione dell'omero (collabora con il gran dorsale) | gleno-omerale (scapolo-omerale) |
| Trapezio, parte trasversa (media) | Adduce (retrae) la scapola | scapolo-toracica |
| Trapezio, parte ascendente (inferiore) | Abbassa la scapola; con la parte discendente la ruota verso l’alto | scapolo-toracica |
| Romboidi (grande e piccolo) | Retraggono ed elevano la scapola, ruotandola verso il basso | scapolo-toracica |
| Deltoide, parte spinale (posteriore) | Estensione, extrarotazione e abduzione orizzontale dell'omero | gleno-omerale (scapolo-omerale) |
| Bicipite brachiale e brachiale | Sinergisti nelle tirate: flessione del gomito | gomito |

**Note pratiche.** Pensare alla tirata come a un movimento in due tempi: prima la scapola (retrazione/depressione), poi l'omero. Il gran dorsale lavora soprattutto in estensione e adduzione dell'omero: tirare 'con i gomiti' verso le anche più che con le mani. Il trapezio medio-inferiore e i romboidi stabilizzano la scapola e bilanciano le spinte: un buon rapporto tirate/spinte (almeno 1:1) favorisce la salute della spalla.

### Spalle

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Deltoide, parte clavicolare (anteriore) | Flessione, intrarotazione e (sotto i 60° circa) adduzione dell'omero | gleno-omerale (scapolo-omerale) |
| Deltoide, parte acromiale (laterale) | Abduzione dell'omero (motore principale) | gleno-omerale (scapolo-omerale) |
| Deltoide, parte spinale (posteriore) | Estensione ed extrarotazione dell'omero; abduzione orizzontale | gleno-omerale (scapolo-omerale) |
| Sovraspinato | Avvia l'abduzione e centra la testa omerale nella glena | gleno-omerale (scapolo-omerale) |
| Infraspinato e piccolo rotondo | Extrarotazione dell'omero; depressione/centraggio della testa omerale | gleno-omerale (scapolo-omerale) |
| Sottoscapolare | Intrarotazione dell'omero; stabilizzazione anteriore | gleno-omerale (scapolo-omerale) |
| Trapezio discendente + dentato anteriore | Rotazione verso l’alto della scapola durante l’elevazione del braccio | scapolo-toracica |

**Note pratiche.** Ritmo scapolo-omerale circa 2:1: su 90° di abduzione, ~60° avvengono nella gleno-omerale e ~30° per rotazione della scapola. Oltre 80-90° l'omero deve extraruotare per far passare la grande tuberosità sotto l'arco coraco-acromiale: alzate laterali e lento sopra la testa vanno eseguiti con il braccio leggermente extraruotato (pollice non rivolto verso il basso) e nel piano della scapola (~30° avanti al piano frontale). La parte clavicolare e spinale del deltoide sotto i 60° di abduzione si oppongono all'alzata, sopra i 60° la aiutano. La cuffia dei rotatori è il primo stabilizzatore attivo: allenarla in extrarotazione con carichi leggeri.

### Bicipiti

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Bicipite brachiale | Flessione del gomito e potente supinazione dell'avambraccio (massima a gomito flesso ~90°); debole flessione della spalla. Biarticolare | gomito e radio-ulnare prossimale; gleno-omerale |
| Brachiale | Flessione del gomito, indipendente dalla posizione dell’avambraccio (flessore "puro") | gomito (omero-ulnare) |
| Brachioradiale | Flessione del gomito, più efficace in semipronazione (presa neutra/a martello) | gomito |

**Note pratiche.** Il bicipite supina e flette: la presa supina lo enfatizza, la presa a martello sposta il lavoro su brachiale e brachioradiale, la presa prona lo mette in svantaggio. Essendo biarticolare, con il braccio dietro al corpo (curl su panca inclinata) parte già allungato; con il braccio avanti (panca Scott) lavora più accorciato. Mantenere i gomiti fermi accanto al tronco per non trasformare il curl in una flessione di spalla.

### Tricipiti

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Tricipite brachiale, capo lungo | Estensione del gomito; estensione e adduzione dell'omero (biarticolare) | gomito e gleno-omerale |
| Tricipite brachiale, capi laterale e mediale | Estensione del gomito (monoarticolari) | gomito (omero-ulnare) |
| Anconeo | Estensione del gomito; stabilizza l’articolazione | gomito |

**Note pratiche.** Il capo lungo origina dalla scapola: si allunga con il braccio elevato sopra la testa (estensioni overhead, French press) ed è più accorciato con il braccio lungo il fianco (pushdown). Per un lavoro completo combinare posizioni diverse. Tenere il gomito stabile e non bloccare l'estensione in modo balistico.

### Avambracci

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Flessori del carpo (radiale e ulnare) e palmare lungo | Flessione palmare del polso; il radiale abduce, l’ulnare adduce la mano | polso (radiocarpica e mediocarpica) |
| Flessori superficiale e profondo delle dita | Flessione delle dita (presa) e, secondariamente, del polso | dita e polso |
| Estensori radiali (lungo e breve) e ulnare del carpo | Estensione dorsale del polso; stabilizzano il polso durante la presa | polso |
| Brachioradiale | Flessione del gomito in semipronazione | gomito |
| Pronatore rotondo/quadrato e supinatore | Pronazione e supinazione dell’avambraccio | radio-ulnari prossimale e distale |

**Note pratiche.** La forza di presa dipende anche dagli estensori del polso, che tengono il polso leggermente esteso (posizione in cui i flessori delle dita esprimono più forza). Nei carichi pesanti mantenere il polso neutro, in linea con l'avambraccio. Flessori ed estensori originano da epitroclea ed epicondilo: volumi eccessivi di presa possono irritare queste inserzioni.

### Addome

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Retto dell'addome | Flessione del tronco (avvicina torace e bacino, retroversione); aumenta la pressione addominale | rachide toraco-lombare |
| Obliquo esterno | Flessione e inclinazione laterale del tronco; rotazione verso il lato opposto | rachide toraco-lombare |
| Obliquo interno | Flessione e inclinazione laterale; rotazione verso lo stesso lato | rachide toraco-lombare |
| Trasverso dell'addome | Comprime l’addome ("corsetto"), aumenta la pressione intra-addominale e la rigidità del tronco | parete addominale / stabilizzazione lombo-pelvica |
| Ileopsoas (sinergista) | Flessione dell'anca; con femore fisso flette il bacino e il tronco (sit-up, leg raise) | anca (coxo-femorale) e rachide lombare |

**Note pratiche.** La funzione principale degli addominali in palestra è anti-movimento: resistere a estensione (plank, rollout), inclinazione (side plank, trasporto monolaterale) e rotazione (Pallof press). Nei sit-up e leg raise gran parte del lavoro è dell'ileopsoas, che tira la colonna lombare in lordosi: se l'addome non mantiene la retroversione, la zona lombare va in sofferenza. Espirare durante la fase di sforzo e imparare il 'bracing' (contrazione a 360° del tronco).

### Lombari

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Erettori della colonna (ileocostale, lunghissimo, spinale) | Bilaterale: estensione del rachide; monolaterale: inclinazione laterale. In palestra lavorano soprattutto in isometria per mantenere il rachide neutro | rachide (articolazioni intervertebrali e zigoapofisarie) |
| Multifido | Estensione e stabilizzazione segmentale; rotazione verso il lato opposto | rachide lombare |
| Quadrato dei lombi | Inclinazione laterale del tronco e del bacino; stabilizza lateralmente la colonna lombare | rachide lombare e bacino |
| Grande gluteo e ischiocrurali (sinergisti) | Estensione dell'anca: sono i veri motori di stacchi e hyperextension | anca |

**Note pratiche.** Neutralità del rachide: sotto carico mantenere le curve fisiologiche (lordosi lombare moderata). Il rachide lombare ha poca rotazione (~5° per lato in tutto il tratto lombare) ed è orientato alla flesso-estensione: evitare flessione + rotazione sotto carico, che sollecitano i dischi. Il movimento deve avvenire nell'anca, non nella zona lombare. La flessione massima del rachide a carico elevato (schiena 'a gatto') è la principale fonte di rischio negli stacchi.

### Glutei

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Grande gluteo | Estensione ed extrarotazione dell'anca; estende il bacino (raddrizzamento del tronco); le fibre superiori aiutano l'abduzione | anca (coxo-femorale) |
| Medio gluteo | Abduzione dell'anca; fibre anteriori intrarotazione, posteriori extrarotazione; stabilizza il bacino in appoggio monopodalico | anca |
| Piccolo gluteo | Abduzione e intrarotazione dell'anca; stabilizzazione del bacino | anca |
| Ischiocrurali (sinergisti) | Estensione dell'anca | anca |

**Note pratiche.** Il grande gluteo è massimamente impegnato nelle estensioni d'anca da posizione flessa (squat profondo, hip thrust, stacco). Il medio gluteo controlla il ginocchio sul piano frontale: se è debole il bacino cade dal lato opposto (segno di Trendelenburg) e il ginocchio tende a collassare verso l'interno negli affondi e negli squat monopodalici.

### Quadricipiti

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Retto femorale | Estensione del ginocchio e flessione dell'anca (biarticolare) | ginocchio (femoro-tibiale) e anca |
| Vasto laterale, mediale e intermedio | Estensione del ginocchio (monoarticolari); il vasto mediale contribuisce alla stabilità della rotula | ginocchio (femoro-tibiale e femoro-rotulea) |
| Sartorio | Flessione, abduzione ed extrarotazione dell'anca; flessione del ginocchio | anca e ginocchio |

**Note pratiche.** La rotula è un osso sesamoide che aumenta il braccio di leva del quadricipite. Il retto femorale, biarticolare, lavora poco nello squat profondo (si accorcia al ginocchio mentre si allunga all'anca) ed è più impegnato in leg extension e movimenti con anca estesa. Più il ginocchio avanza oltre la punta del piede, maggiore è il momento sul ginocchio: non è vietato, ma va dosato secondo tolleranza.

### Femorali (ischiocrurali)

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Bicipite femorale, capo lungo | Estensione dell'anca; flessione ed extrarotazione del ginocchio (biarticolare) | anca e ginocchio |
| Bicipite femorale, capo breve | Flessione ed extrarotazione del ginocchio (monoarticolare: non agisce sull’anca) | ginocchio |
| Semitendinoso | Estensione dell'anca; flessione e intrarotazione del ginocchio | anca e ginocchio |
| Semimembranoso | Estensione dell'anca; flessione e intrarotazione del ginocchio | anca e ginocchio |
| Grande adduttore, parte ischiatica (sinergista) | Estensione e intrarotazione dell'anca | anca |
| Gastrocnemio (sinergista) | Collabora alla flessione del ginocchio | ginocchio |

**Note pratiche.** Gli ischiocrurali sono biarticolari: lavorano all'anca negli hinge (stacco rumeno, good morning) e al ginocchio nei leg curl; servono entrambi. Allenarli in allungamento (eccentrico negli hinge, Nordic curl) protegge dagli stiramenti tipici dello sprint. Nel leg curl sdraiato (anca estesa) gli ischiocrurali si accorciano su entrambe le articolazioni e si avvicinano all'insufficienza attiva; nel leg curl da seduto l'anca flessa li mantiene allungati, condizione favorevole allo stimolo ipertrofico.

### Polpacci

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Gastrocnemio (gemelli mediale e laterale) | Flessione plantare della caviglia; contribuisce alla flessione del ginocchio (biarticolare) | caviglia (talo-crurale) e ginocchio |
| Soleo | Flessione plantare (monoarticolare, muscolo posturale) | caviglia (talo-crurale) |
| Tibiale posteriore e peronei | Flessione plantare accessoria; inversione (tibiale posteriore) ed eversione (peronei); sostegno degli archi plantari | caviglia e sotto-astragalica |
| Tibiale anteriore (antagonista) | Flessione dorsale e inversione del piede | caviglia e sotto-astragalica |

**Note pratiche.** Il gastrocnemio attraversa il ginocchio: si allena meglio a ginocchio esteso (calf in piedi). A ginocchio flesso (calf da seduto) il gastrocnemio è accorciato e il lavoro passa soprattutto al soleo. Usare l'intera escursione (allungamento completo in basso, pausa) e non rimbalzare. Una buona flessione dorsale (20-30°) è necessaria per squat profondi e affondi.

### Adduttori

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Grande adduttore | Adduzione dell'anca; la parte ischiatica estende e intraruota l'anca | anca (coxo-femorale) |
| Adduttore lungo e breve | Adduzione dell'anca; aiutano la flessione fino a ~70° e l'estensione oltre ~80° di flessione | anca |
| Pettineo | Adduzione e flessione dell'anca | anca |
| Gracile | Adduzione dell'anca; flessione e intrarotazione del ginocchio (biarticolare, zampa d'oca) | anca e ginocchio |

**Note pratiche.** Gli adduttori sono molto attivi nello squat profondo e a gambe larghe (sumo): il grande adduttore è un potente estensore d'anca dalla posizione flessa. La loro funzione cambia con l'angolo dell'anca. Riscaldarli con gradualità: gli stiramenti inguinali sono frequenti nei cambi di direzione e negli allungamenti balistici.

### Abduttori

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Medio gluteo | Abduzione dell'anca; stabilizza il bacino in appoggio su una gamba | anca (coxo-femorale) |
| Piccolo gluteo | Abduzione e intrarotazione dell'anca | anca |
| Tensore della fascia lata | Abduzione, flessione e intrarotazione dell'anca; tende la fascia lata e stabilizza il ginocchio lateralmente | anca e (tramite il tratto ileotibiale) ginocchio |
| Piriforme | Extrarotazione e abduzione dell'anca (con anca estesa) | anca |

**Note pratiche.** Gli abduttori lavorano soprattutto in isometria per tenere il bacino orizzontale quando si è in appoggio su una gamba (camminata, corsa, affondi). Negli esercizi di abduzione non compensare inclinando il tronco o ruotando il bacino all'indietro: il movimento deve avvenire nell'anca, con escursione limitata (30-45°).

### Collo

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Sternocleidomastoideo | Monolaterale: inclinazione omolaterale e rotazione controlaterale della testa; bilaterale: porta la testa in avanti ed estende la testa sull’atlante; inspiratorio accessorio | rachide cervicale e atlanto-occipitale |
| Scaleni | Inclinazione laterale del rachide cervicale; elevano le prime coste | rachide cervicale |
| Splenio della testa e del collo | Estensione del rachide cervicale e della testa; rotazione omolaterale | rachide cervicale |
| Trapezio, parte discendente | Eleva la scapola; estende la testa e la ruota verso il lato opposto | scapolo-toracica e rachide cervicale |
| Lungo del collo e lungo della testa | Flessione profonda del rachide cervicale e della testa (stabilizzatori anteriori) | rachide cervicale |

**Note pratiche.** Il rachide cervicale è il tratto più mobile (circa metà della rotazione avviene tra atlante ed epistrofeo). Allenare il collo con carichi bassi, movimenti lenti e controllati, senza rimbalzi. Negli esercizi generali tenere la testa in linea con il tronco (sguardo leggermente in basso negli hinge), evitando di iperestendere il collo.

### Cardio

| Muscolo | Azione rilevante per l'allenamento | Articolazione |
|---|---|---|
| Cuore (miocardio) | Aumenta frequenza e gittata per portare ossigeno ai muscoli; con l’allenamento aerobico migliora la gittata sistolica | nessuna (apparato cardiovascolare) |
| Diaframma e intercostali | Muscoli della respirazione: il diaframma è il principale inspiratorio; gli intercostali esterni elevano, gli interni abbassano le coste | articolazioni costo-vertebrali (gabbia toracica) |
| Grandi muscoli degli arti inferiori (quadricipite, glutei, ischiocrurali, tricipite della sura) | Generano la propulsione in corsa, bici, step e vogatore | anca, ginocchio, caviglia |

**Note pratiche.** Nel lavoro cardio il fattore limitante è l'apparato cardiorespiratorio, non un singolo muscolo. Scegliere mezzi a basso impatto (bici, ellittica, vogatore) in caso di problemi articolari. Mantenere la postura anche quando subentra la fatica: nel vogatore spingere prima con le gambe, poi estendere l'anca e solo alla fine tirare con le braccia.

### Mobilità

**Note pratiche.** Principi di allungamento: la mobilità articolare dipende da forma delle superfici articolari, capsula e legamenti e dall'estensibilità dei muscoli. La sedentarietà prolungata può ridurre l'estensione d'anca: allungare con regolarità i flessori dell'anca (ileopsoas, retto femorale). Usare mobilità dinamica prima dell'allenamento e allungamento statico (20-60 s, senza dolore) a fine seduta. I muscoli biarticolari (retto femorale, ischiocrurali, gastrocnemio) si allungano completamente solo agendo su entrambe le articolazioni. Respirare lentamente ed evitare molleggi.

## 3. Schemi di movimento (pattern)

### Spinta orizzontale

- **Articolazioni:** spalla (gleno-omerale): adduzione orizzontale e flessione; gomito: estensione; scapola: retrazione stabile (panca) o protrazione (piegamenti)
- **Piano:** trasversale (sagittale nelle spinte a gomiti stretti)

Spingere un carico lontano dal petto, perpendicolare al tronco (panca piana, piegamenti, chest press). Agonista il grande pettorale; sinergisti deltoide anteriore e tricipite; stabilizzatori cuffia dei rotatori, dentato anteriore, trapezio medio-inferiore e romboidi che tengono la scapola ferma. Nei piegamenti il dentato anteriore lavora di più perché la scapola è libera di protrarsi.

**Errori comuni**

- Gomiti a 90° dal tronco (stress anteriore sulla spalla)
- Scapole che si sollevano e si protraggono sotto il bilanciere
- Glutei che si staccano dalla panca o lordosi esasperata
- Rimbalzare il bilanciere sul petto
- Polsi piegati all’indietro

**Sicurezza**

- Gomiti a 45-70° dal tronco
- Scapole addotte e depresse, piedi saldi a terra
- Polso neutro sopra il gomito
- Usare sempre un assistente o le sicure con carichi elevati
- Fermarsi senza dolore anteriore di spalla

### Spinta verticale

- **Articolazioni:** spalla (gleno-omerale): flessione/abduzione; scapola: rotazione verso l’alto ed elevazione; gomito: estensione
- **Piano:** sagittale / frontale (piano della scapola)

Spingere il carico sopra la testa (lento avanti, military press, shoulder press). Agonista il deltoide (parti clavicolare e acromiale); sinergisti tricipite, trapezio (discendente e ascendente) e dentato anteriore, che ruotano la scapola verso l'alto secondo il ritmo scapolo-omerale; il tronco (addome, glutei) stabilizza per evitare l'iperlordosi.

**Errori comuni**

- Inarcare la zona lombare per compensare la scarsa mobilità di spalla
- Spingere il bilanciere in avanti invece che in verticale
- Lento dietro la nuca con mobilità insufficiente
- Scrollare le spalle verso le orecchie in modo eccessivo

**Sicurezza**

- Glutei e addome contratti, costole "chiuse"
- Testa che arretra per far passare il bilanciere e poi rientra sotto il carico
- Verificare prima la flessione di spalla (braccio vicino all’orecchio senza inarcare)
- Preferire il davanti alla nuca

### Tirata orizzontale

- **Articolazioni:** spalla (gleno-omerale): estensione (o abduzione orizzontale con gomiti larghi); scapola: retrazione; gomito: flessione
- **Piano:** sagittale (trasversale con gomiti larghi)

Tirare un carico verso il tronco (rematore con bilanciere o manubrio, pulley basso, rematore ai cavi). Agonisti gran dorsale, trapezio medio, romboidi e deltoide posteriore; sinergisti bicipite, brachiale e brachioradiale. Nei rematori a busto flesso erettori, glutei e ischiocrurali lavorano in isometria per tenere il tronco fermo.

**Errori comuni**

- Usare lo slancio del tronco (cheating)
- Schiena arrotondata nel rematore a busto flesso
- Tirare solo con le braccia senza retrarre le scapole
- Spalle che ruotano in avanti a fine movimento

**Sicurezza**

- Rachide neutro e anca flessa nel rematore libero
- Prima retrarre la scapola, poi flettere il gomito
- Tirare verso l’ombelico/anche per il gran dorsale, verso il petto per il dorso alto
- Controllare la fase eccentrica

### Tirata verticale

- **Articolazioni:** spalla (gleno-omerale): adduzione (presa larga) o estensione (presa stretta/supina); scapola: depressione e rotazione verso il basso; gomito: flessione
- **Piano:** frontale (presa larga) / sagittale (presa stretta)

Tirare dall'alto verso il basso o portare il corpo verso la sbarra (trazioni, lat machine). Agonisti gran dorsale e grande rotondo; sinergisti bicipite, brachiale, trapezio ascendente, romboidi e pettorale (parte sternocostale). Il gran dorsale esprime più forza partendo dal braccio elevato: iniziare il movimento abbassando le scapole.

**Errori comuni**

- Tirare dietro la nuca
- Dondolare o inarcare troppo il tronco
- Escursione parziale senza allungare in alto
- Spalle che salgono verso le orecchie a inizio trazione

**Sicurezza**

- Tirare davanti, verso la parte alta del petto
- Avviare con la depressione delle scapole
- Scendere controllati fino a braccia quasi distese senza "appendersi" passivamente di colpo
- Usare elastici o la macchina assistita se non si completano ripetizioni pulite

### Squat

- **Articolazioni:** anca: flessione/estensione; ginocchio: flessione/estensione; caviglia: flessione dorsale/plantare; rachide: stabilizzazione in posizione neutra
- **Piano:** sagittale

Accosciata con entrambi i piedi a terra, anca e ginocchio che si piegano insieme (squat con bilanciere, goblet, pressa). Agonisti quadricipite (estensione del ginocchio), grande gluteo e grande adduttore (estensione dell'anca); sinergisti ischiocrurali e soleo; stabilizzatori erettori, addominali e medio gluteo, che controlla l'allineamento del ginocchio. La profondità dipende soprattutto dalla flessione d'anca e dalla flessione dorsale di caviglia.

**Errori comuni**

- Ginocchia che collassano verso l’interno (valgo dinamico)
- Talloni che si sollevano
- Arrotondamento lombare in fondo al movimento ("butt wink") con carico
- Busto che crolla in avanti e anche che salgono prima delle spalle
- Scendere oltre la profondità che si controlla

**Sicurezza**

- Ginocchia nella direzione delle punte dei piedi
- Peso su tutto il piede, talloni a terra
- Bracing addominale prima di scendere
- Profondità limitata a quella in cui il rachide resta neutro
- Sicure del rack regolate all’altezza giusta

### Hinge (cerniera d'anca)

- **Articolazioni:** anca: flessione/estensione (movimento principale); ginocchio: lieve flessione, quasi fisso; rachide: isometria in posizione neutra
- **Piano:** sagittale

Cerniera d'anca: il busto si inclina portando indietro il bacino con ginocchia poco flesse (stacco, stacco rumeno, good morning, hip thrust, kettlebell swing). Agonisti grande gluteo e ischiocrurali (capi biarticolari) con la parte ischiatica del grande adduttore; gli erettori della colonna lavorano in isometria per tenere la schiena neutra; dorsali e trapezi tengono il carico vicino al corpo.

**Errori comuni**

- Flettere la schiena invece dell’anca
- Carico lontano dalle gambe
- Trasformare il movimento in uno squat piegando troppo le ginocchia
- Iperestendere la zona lombare in chiusura
- Strattonare il bilanciere da terra

**Sicurezza**

- Bilanciere a contatto con le gambe per tutto il movimento
- Scendere solo finché la schiena resta neutra (spesso a metà tibia nel rumeno)
- Chiudere con i glutei, non inarcando la schiena
- Sguardo leggermente in basso, collo in linea
- Mettere "in tensione" il bilanciere prima di staccarlo

### Affondo / monopodalico

- **Articolazioni:** anca: flessione/estensione (e controllo di abduzione/rotazione); ginocchio: flessione/estensione; caviglia: flessione dorsale
- **Piano:** sagittale con forte richiesta di stabilità frontale

Movimento con gambe divise o su una gamba sola (affondi, split squat, bulgaro, step-up). Agonisti quadricipite e grande gluteo della gamba anteriore; stabilizzatori medio e piccolo gluteo, adduttori e muscoli del piede, che tengono bacino e ginocchio allineati. Nella gamba posteriore l'ileopsoas e il retto femorale vengono allungati.

**Errori comuni**

- Ginocchio anteriore che cade verso l’interno
- Bacino che si inclina o ruota
- Passo troppo corto o con piedi sulla stessa linea (base instabile)
- Spinta dalla gamba posteriore invece che dall’anteriore

**Sicurezza**

- Piedi alla larghezza delle anche, come su due binari
- Ginocchio anteriore sopra il piede
- Tronco eretto e addome attivo
- Iniziare a corpo libero o con appoggio per l’equilibrio

### Core

- **Articolazioni:** rachide: isometria (anti-estensione, anti-flessione laterale, anti-rotazione) o flessione/rotazione controllata; bacino: controllo dell’antiversione/retroversione; anca: flessione nei leg raise
- **Piano:** multiplanare

Esercizi per il tronco: plank, side plank, dead bug, Pallof press, rollout, crunch, leg raise. Agonisti retto dell'addome, obliqui e trasverso; stabilizzatori multifido, quadrato dei lombi, glutei e diaframma. Il tronco funziona come un cilindro rigido che trasmette la forza tra arti inferiori e superiori.

**Errori comuni**

- Zona lombare che si inarca nel plank o nel rollout
- Trattenere il respiro a lungo
- Tirare la testa con le mani nei crunch
- Leg raise con lordosi: lavora solo l’ileopsoas

**Sicurezza**

- Bacino in leggera retroversione e costole basse
- Respirare mantenendo la contrazione (bracing)
- Privilegiare la qualità: interrompere la serie quando la posizione cede
- Progredire per durata e leva prima che per carico

### Isolamento

- **Articolazioni:** una sola articolazione principale (es. gomito nel curl, spalla nelle alzate laterali, ginocchio nella leg extension)
- **Piano:** variabile secondo l'esercizio

Esercizi monoarticolari che concentrano il lavoro su un muscolo o gruppo (curl, French press, alzate, leg extension, leg curl, calf). L'agonista è il muscolo che compie l'azione sull'articolazione allenata; il resto del corpo deve restare fermo e funge da stabilizzatore. Il braccio di leva del carico cambia durante l'escursione: il punto più duro è dove il carico è più lontano dall'articolazione.

**Errori comuni**

- Usare lo slancio o muovere altre articolazioni
- Escursione parziale
- Carichi eccessivi che spostano lo stress sui tendini
- Fase eccentrica non controllata

**Sicurezza**

- Carico moderato, 8-15 ripetizioni
- Escursione completa ma senza dolore
- Movimento lento soprattutto in discesa
- Allineare l’asse dell’articolazione con il perno della macchina

### Pliometria

- **Articolazioni:** anca: estensione esplosiva; ginocchio: estensione esplosiva; caviglia: flessione plantare esplosiva; in atterraggio: flessione controllata delle stesse articolazioni
- **Piano:** sagittale (frontale nei balzi laterali)

Salti e balzi che sfruttano il ciclo allungamento-accorciamento: una rapida fase eccentrica di atterraggio seguita subito dalla spinta concentrica (box jump, salti, lanci con palla medica). Agonisti grande gluteo, quadricipite e tricipite della sura con il tendine d'Achille che restituisce energia elastica; stabilizzatori medio gluteo e muscoli del piede per l'allineamento in atterraggio.

**Errori comuni**

- Atterrare rigidi o sui talloni
- Ginocchia che collassano verso l’interno in atterraggio
- Troppi contatti o esecuzione in stato di fatica
- Altezza del box eccessiva

**Sicurezza**

- Imparare prima l’atterraggio morbido (avampiede, ginocchia e anche flesse)
- Volume basso (es. 40-100 contatti a seduta) e recupero completo
- Superficie non scivolosa e ammortizzata
- Sconsigliata con dolori a ginocchio, caviglia o tendini

### Sollevamenti olimpici

- **Articolazioni:** anca, ginocchio e caviglia: tripla estensione esplosiva; spalla: elevazione e rotazione per la ricezione; gomito e polso: flessione/estensione nella ricezione; rachide: neutralità
- **Piano:** sagittale

Movimenti esplosivi di sollevamento pesi (girata, strappo e varianti, high pull). La potenza nasce dalla tripla estensione di anca, ginocchio e caviglia (grande gluteo, quadricipite, ischiocrurali, tricipite della sura); trapezio e deltoidi guidano il bilanciere vicino al corpo; nella ricezione si lavora come in uno squat frontale o overhead. Richiedono tecnica, mobilità di spalla, polso e caviglia.

**Errori comuni**

- Tirare con le braccia prima della tripla estensione
- Bilanciere che si allontana dal corpo
- Ricezione con schiena flessa o gomiti bassi
- Carichi alti con tecnica non consolidata

**Sicurezza**

- Imparare la tecnica con bastone o bilanciere scarico, meglio con un istruttore
- Rachide neutro dalla partenza
- Poche ripetizioni (1-5) e recupero ampio
- Usare dischi in gomma e spazio libero intorno per poter abbandonare il carico

### Trasporto (carry)

- **Articolazioni:** rachide: isometria (anti-flessione laterale e anti-rotazione); spalla e scapola: stabilizzazione (depressione/retrazione); mano e polso: presa isometrica; anca, ginocchio, caviglia: deambulazione
- **Piano:** frontale (stabilità) durante locomozione sagittale

Camminare con carichi in mano, sopra la testa o davanti al petto (farmer walk, suitcase carry, carry overhead). Lavorano in isometria flessori delle dita, trapezi, quadrato dei lombi e obliqui; il medio gluteo stabilizza il bacino a ogni passo. Nella versione monolaterale gli addominali del lato opposto impediscono l'inclinazione laterale.

**Errori comuni**

- Inclinarsi verso il lato del carico
- Spalle tirate in avanti o elevate
- Passi lunghi e instabili
- Perdere la presa a fine serie e lasciar cadere il carico male

**Sicurezza**

- Tronco eretto e addome attivo
- Passi corti e controllati
- Sollevare e appoggiare i carichi con tecnica di stacco
- Percorso libero da ostacoli

### Cardio

- **Articolazioni:** anca, ginocchio e caviglia: flesso-estensione ciclica; spalla e gomito: movimenti ciclici (vogatore, ellittica)
- **Piano:** sagittale

Attività cicliche e prolungate (corsa, bici, ellittica, vogatore, corda) per migliorare la capacità aerobica. I motori principali sono i grandi muscoli degli arti inferiori; cuore, diaframma e muscoli respiratori sostengono lo sforzo. Il controllo posturale del tronco resta importante quando subentra la fatica.

**Errori comuni**

- Intensità troppo alta fin dall’inizio
- Postura che cede con la fatica (schiena curva su bici o vogatore)
- Aumentare il volume troppo rapidamente
- Ignorare dolori articolari ricorrenti

**Sicurezza**

- Riscaldamento progressivo di 5-10 minuti
- Aumentare il volume settimanale con gradualità (circa 10%)
- Usare mezzi a basso impatto con problemi a ginocchia o caviglie
- Idratarsi e controllare l’intensità (parlare a frasi brevi)

### Mobilità

- **Articolazioni:** tutte le articolazioni coinvolte, secondo l’esercizio (anca, spalla, rachide toracico, caviglia in particolare)
- **Piano:** multiplanare

Esercizi per mantenere o aumentare l'ampiezza di movimento: mobilità dinamica, allungamenti statici, foam roller. Il muscolo allungato è l'antagonista del movimento eseguito; i muscoli biarticolari richiedono di posizionare entrambe le articolazioni. L'obiettivo è raggiungere le ampiezze necessarie agli esercizi (es. flessione dorsale di caviglia per lo squat, flessione di spalla per lo slancio sopra la testa).

**Errori comuni**

- Molleggiare o forzare oltre il dolore
- Compensare con altre articolazioni (es. lordosi lombare allungando i flessori d’anca)
- Allungamenti statici lunghi subito prima di sforzi massimali
- Trattenere il respiro

**Sicurezza**

- Tensione tollerabile, mai dolore acuto
- Mobilità dinamica prima, statica dopo l’allenamento
- Tenere le posizioni statiche 20-60 secondi respirando lentamente
- Rispettare limiti articolari legati a infortuni o protesi

## 4. Ampiezze articolari di riferimento (metodo neutro-zero)

Valori medi indicativi in gradi, a partire dalla posizione neutro-zero. Servono a capire quanta escursione serve a un esercizio, non come test diagnostico.

### Spalla (gleno-omerale + cingolo scapolare)

| Movimento | Ampiezza |
|---|---|
| Flessione (elevazione anteriore) | 150-170° |
| Estensione | ~40° |
| Abduzione | fino a ~180° con rotazione della scapola (solo ~60° se il braccio è intraruotato) |
| Adduzione | 20-40° |
| Extrarotazione (braccio lungo il fianco) | 40-60° (aumenta a braccio abdotto) |
| Intrarotazione | ~95° (mano dietro la schiena) |
| Ritmo scapolo-omerale | ~2:1 (su 90° di abduzione: 60° gleno-omerale, 30° scapola) |

### Gomito e avambraccio

| Movimento | Ampiezza |
|---|---|
| Flessione | ~150° |
| Estensione | 0-10° |
| Pronazione | 80-90° |
| Supinazione | 80-90° |

### Polso

| Movimento | Ampiezza |
|---|---|
| Flessione palmare | 60-80° |
| Estensione dorsale | 40-60° |
| Abduzione radiale | ~20° |
| Abduzione ulnare | 30-40° |

### Colonna vertebrale (valori medi per regione)

| Movimento | Cervicale | Toracica | Lombare | Totale |
|---|---|---|---|---|
| Flessione | ~65° | ~35° | ~50° | ~150° |
| Estensione | ~40° | ~25° | ~35° | ~100° |
| Inclinazione laterale (per lato) | ~35° | ~20° | ~20° | ~75° |
| Rotazione (per lato) | ~50° (di cui ~35° tra atlante ed epistrofeo) | ~35° | ~5° | ~90° |

La colonna lombare ruota pochissimo: le rotazioni del tronco devono venire soprattutto da tratto toracico e anche.

### Anca

| Movimento | Ampiezza |
|---|---|
| Flessione | 130-140° (a ginocchio flesso) |
| Estensione | ~20° |
| Abduzione | 30-45° |
| Adduzione | 20-30° |
| Intrarotazione | 30-40° |
| Extrarotazione | 40-50° |

### Ginocchio

| Movimento | Ampiezza |
|---|---|
| Flessione | 120-150° |
| Estensione | 5-10° |
| Extrarotazione (ginocchio flesso a 90°) | 30-40° |
| Intrarotazione (ginocchio flesso a 90°) | ~10° |

In estensione completa la rotazione è praticamente nulla (legamenti collaterali tesi). In intrarotazione i crociati si avvolgono tra loro e si tendono: è il motivo per cui l'intrarotazione ha un'escursione minore dell'extrarotazione. A parte, come dato epidemiologico: il meccanismo tipico di lesione del legamento crociato anteriore è il ginocchio flesso in valgo combinato con una rotazione.

### Caviglia e piede

| Movimento | Ampiezza |
|---|---|
| Flessione plantare (talo-crurale) | 40-50° |
| Flessione dorsale (talo-crurale) | 20-30° |
| Inversione / eversione del calcagno (sotto-astragalica) | ~20° / ~10° |
| Supinazione / pronazione totale del piede | ~60° / ~30° |

## 5. Fonti

- M. Schünke, E. Schulte, U. Schumacher – *Prometheus. Atlante di anatomia. Anatomia generale e apparato locomotore*, ed. italiana a cura di E. Gaudio, EdiSES. Consultati: anatomia generale (meccanica articolare, forme articolari, leve, metodo neutro-zero, muscoli e tendini); tronco (mobilità del rachide, muscoli del dorso e dell'addome); arto superiore (articolazioni di spalla, gomito, polso; muscoli del cingolo, della spalla, del braccio); arto inferiore (articolazioni di anca, ginocchio, caviglia; muscoli dell'anca, della coscia, della gamba).
- Riassunto anatomico personale dell'utente: *Riassunto anatomico – Muscoli e articolazioni* (origini, inserzioni, innervazioni, azioni, ampiezze articolari), derivato da Prometheus.
- NSCA – G. G. Haff, N. T. Triplett (a cura di), *Essentials of Strength Training and Conditioning*, Human Kinetics: indicazioni tecniche per l'esecuzione degli esercizi, la pliometria e la sicurezza.

*Rielaborazione: i contenuti sono sintetizzati con parole proprie e applicati all'allenamento; per le descrizioni anatomiche complete fare riferimento ai testi originali.*

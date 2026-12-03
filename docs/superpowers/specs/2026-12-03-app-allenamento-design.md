# App di allenamento personale – Documento di progetto

Data: 2026-12-03 · Utente unico: Simone (massoterapista, studia anatomia sul Prometheus)

## 1. Intento e perché
Simone vuole un'app personale, da usare in palestra o a casa dal proprio iPhone, per allenarsi sia a corpo libero sia con i pesi.
Vuole:
- un catalogo di esercizi diviso per gruppo muscolare, dove per ogni esercizio si vede **come si esegue il movimento** e **quali muscoli lavorano** (con riferimento anatomico serio, Prometheus);
- inserire i propri dati (foto, peso, altezza, età) e un obiettivo (aumentare la massa o dimagrire) e ottenere **schede di allenamento costruite su misura**, basate su fonti scientifiche attendibili;
- seguire i propri progressi nel tempo.

Utente unico: solo lui. Nessun cliente, nessun account.

## 2. Obiettivi
1. Catalogo di ~800+ esercizi (pesi, macchine, cavi, kettlebell, elastici, corpo libero, stretching) in **italiano**, filtrabile per gruppo muscolare, attrezzatura, livello, tipo.
2. Scheda esercizio: animazione a 2 fotogrammi (posizione iniziale ↔ finale in dissolvenza alternata), **mappa anatomica SVG** fronte/retro con muscoli primari (rosso) e secondari (arancio) evidenziati, istruzioni passo-passo, scheda biomeccanica (articolazioni coinvolte, piano di movimento, azione muscolare secondo Prometheus, errori comuni, consigli di sicurezza).
3. Profilo: sesso, età, altezza, peso, obiettivo (massa / dimagrimento / ricomposizione / forza), esperienza (principiante / intermedio / avanzato), giorni a settimana (2–6), durata seduta, attrezzatura disponibile (palestra completa / manubri+panca a casa / solo corpo libero, combinabili), limitazioni/infortuni (zone da evitare: spalla, ginocchio, schiena bassa, polso, gomito, anca, collo).
4. Calcoli: BMI, metabolismo basale (Mifflin-St Jeor), dispendio giornaliero (fattore attività), calorie obiettivo e proteine consigliate (indicative, non un piano alimentare).
5. **Generatore di schede** a regole (deterministico, spiegabile): sceglie split, esercizi, serie, ripetizioni, recupero, RIR, e progressione su un mesociclo di 4–6 settimane con deload. Ogni scelta mostra il "perché" (fonte).
6. Modalità allenamento: seduta guidata, registro serie (kg × ripetizioni × RIR), timer di recupero, sostituzione esercizio con alternativa equivalente (stesso muscolo primario + attrezzatura disponibile).
7. Progressi: storico allenamenti, grafico peso corporeo, grafico 1RM stimato (Epley) per esercizio, volume settimanale per gruppo muscolare, **foto progressi** (fronte/lato/retro, datate) con confronto affiancato tra due date.
8. Funziona **offline**, installabile sulla Home dell'iPhone (PWA). Dati solo sul dispositivo (IndexedDB). Esporta/importa backup (file JSON con foto in base64).
9. Agente Claude **personal-trainer** (globale, `~/.claude/agents/personal-trainer.md`): esperto di biomeccanica e di ogni metodologia di allenamento; revisiona contenuti, regole del generatore e schede.

## 3. Non-obiettivi
- Account, server, sincronizzazione tra dispositivi, uso da parte di clienti.
- Piano alimentare dettagliato (pasti, ricette). Solo calorie e proteine indicative.
- Animazioni 3D o video originali per ogni esercizio.
- App nativa / App Store.
- Analisi automatica della composizione corporea dalle foto.

## 4. Anti-obiettivi (sarebbe un fallimento anche se "funziona")
- Consigli non sicuri o non fondati (es. volumi assurdi, esercizi controindicati con un infortunio dichiarato).
- Affermazioni mediche o diagnostiche.
- Dati personali (foto, peso) che escono dal telefono.
- Testi copiati dal Prometheus: le informazioni sono rielaborate, non riprodotte (opera protetta da copyright).
- App lenta o inutilizzabile senza rete in palestra.

## 5. Vincoli
- iPhone + Safari: PWA con service worker; IndexedDB può essere svuotato da iOS se l'app non viene usata a lungo → richiedere `navigator.storage.persist()`, promemoria backup.
- Hosting GitHub Pages (statico, gratuito, non indicizzato con `robots.txt` + meta noindex). La creazione del repo/attivazione Pages la fa l'utente con istruzioni passo-passo.
- Licenze: free-exercise-db (yuhonas, Unlicense / pubblico dominio) per dati e immagini.
- Lingua dell'interfaccia e dei contenuti: italiano.

## 6. Approcci considerati
| Approccio | Pro | Contro | Esito |
|---|---|---|---|
| **A. PWA (React+Vite)** su GitHub Pages | Gratis, offline, installabile, dati locali, stack già noto (MassoLab) | Dati persi se si svuota Safari → backup | **Scelto dall'utente** |
| B. App nativa iOS (SwiftUI) | Migliore integrazione fotocamera/Salute | Xcode + 99 €/anno o reinstallazione ogni 7 giorni | Scartato |
| C. Artifact Claude | Pubblicazione immediata | Niente offline, spazio foto limitato | Scartato |

## 7. Decisioni tecniche (scelte del costruttore, approvabili)
- **Stack:** React 18 + Vite + TypeScript + Tailwind; `vite-plugin-pwa` (Workbox); `dexie` per IndexedDB; `recharts` per i grafici; React Router (hash router, per Pages).
- **Dati esercizi:** scarico `dist/exercises.json` di free-exercise-db una volta, lo traduco in italiano (nomi, istruzioni, categorie) con script + revisione a lotti, e lo salvo nel repo come `src/data/exercises.it.json`. Campi aggiunti: `gruppo` (gruppo muscolare principale in italiano), `muscoliAnatomici` (nomi Prometheus), `pattern` (spinta orizzontale/verticale, tirata orizzontale/verticale, squat, hinge, affondo, core anti-estensione/rotazione, isolamento, cardio, mobilità), `biomeccanicaId`.
- **Immagini:** servite dalla CDN di free-exercise-db (raw GitHub/jsDelivr), memorizzate dal service worker alla prima visualizzazione (cache-first). Pulsante "Scarica per offline gli esercizi della mia scheda". (Immagini non copiate nel repo per non appesantirlo.)
- **Mappa anatomica:** SVG disegnato a mano, fronte e retro, con ~20 regioni muscolari nominate (pettorale, deltoide ant./lat./post., bicipite, tricipite, avambraccio, trapezio sup./medio-inf., gran dorsale, romboidi, erettori, retto addome, obliqui, glutei, quadricipite, ischiocrurali, adduttori, abduttori/medio gluteo, polpacci, collo). Mappatura dai 17 muscoli di free-exercise-db alle regioni.
- **Gruppi muscolari del catalogo (12):** Petto, Dorso (dorsali, romboidi, trapezio), Spalle, Bicipiti, Tricipiti, Avambracci, Addome e core, Lombari, Glutei, Quadricipiti, Femorali (ischiocrurali), Polpacci, + Adduttori/Abduttori, Collo, Cardio, Mobilità/stretching come filtri secondari.
- **Base di conoscenza biomeccanica:** `src/data/biomeccanica.it.json` + `docs/biomeccanica.md`, scritti rielaborando il Riassunto anatomico esistente (`TCIO MASSO/ANATOMIA/Riassunto_anatomico_muscoli_articolazioni.md`) e i capitoli apparato locomotore del Prometheus (testo estratto dal PDF localmente, solo per studio). Per ogni gruppo: muscoli, origine/inserzione sintetica, azioni, articolazioni e ROM, piani, pattern di esercizio che li allenano, errori e sicurezza. Per ogni **pattern** di movimento: scheda biomeccanica generica collegata agli esercizi.
- **Generatore (regole, con fonti):**
  - Split: 2 gg → full body ×2; 3 gg → full body ×3 (princ.) o PPL; 4 gg → upper/lower ×2; 5 gg → upper/lower + PPL; 6 gg → PPL ×2.
  - Volume per gruppo/settimana: principiante 8–10 serie, intermedio 10–16, avanzato 14–20 (Schoenfeld et al. 2017; ACSM 2009). Frequenza ≥2 volte/settimana per gruppo quando possibile.
  - Massa: 6–12 rip (composti 6–10, isolamento 10–15), RIR 1–3, recupero 2–3 min composti / 60–90 s isolamento; surplus +5–10% TDEE; proteine 1,6–2,2 g/kg (ISSN 2017).
  - Dimagrimento: stesso allenamento coi pesi per conservare massa magra (volume leggermente ridotto, ~80%), circuito/superserie opzionali, + 2–3 sessioni cardio (zona 2 o intervalli) e obiettivo passi giornalieri; deficit −15–20% TDEE; proteine 1,8–2,4 g/kg.
  - Ricomposizione: mantenimento calorico, schema massa.
  - Forza: 3–6 rip composti, 3–5 min recupero, RIR 1–2 (ACSM 2009).
  - Selezione esercizi: per seduta, prima i pattern multiarticolari pertinenti, poi isolamenti; filtra per attrezzatura e livello; esclude esercizi che caricano le zone indicate come infortunate (mappa pattern→zona a rischio); varietà (no doppioni).
  - Progressione: doppia progressione (raggiunto il tetto di ripetizioni su tutte le serie a RIR target → +2,5–5% carico); corpo libero: progressione per variante più difficile/ripetizioni/tempo. Deload alla settimana 5 (o 6): −40–50% volume.
  - Riscaldamento generale + serie di avvicinamento proposte per il primo esercizio.
- **Calcoli:** BMI; BMR Mifflin-St Jeor (1990); TDEE = BMR × fattore attività (1,2–1,9); avviso che sono stime.
- **Foto:** acquisizione da fotocamera/galleria (`<input type=file accept=image/* capture>`), ridimensionate a max 1280 px JPEG 0,8 prima del salvataggio, salvate in IndexedDB come Blob.
- **Sicurezza/privacy:** nessuna chiamata a servizi terzi a parte la CDN immagini esercizi; nessun analytics.
- **Test:** Vitest per generatore e calcoli (casi: ogni obiettivo × giorni × attrezzatura × infortunio); verifica manuale nel browser in viewport mobile.

## 8. Fonti
- Prometheus – Anatomia generale e apparato locomotore (Schünke et al., ed. it. Gaudio) + riassunto personale dell'utente.
- ACSM Position Stand: Progression Models in Resistance Training for Healthy Adults (2009).
- Schoenfeld, Ogborn, Krieger: dose-response weekly volume & hypertrophy (J Sports Sci 2017); frequency meta-analysis (Sports Med 2016).
- ISSN Position Stand: Protein and Exercise (2017).
- Mifflin MD et al. (1990), equazione del metabolismo basale.
- OMS – Linee guida attività fisica (2020).
- NSCA – Essentials of Strength Training and Conditioning (riferimento per tecnica e recuperi).
Le fonti vengono verificate online durante lo sviluppo e citate nell'app (pagina "Fonti").

## 9. Agente personal-trainer
File `~/.claude/agents/personal-trainer.md`, modello opus, in italiano, nello stesso stile degli agenti MassoLab. Competenze: biomeccanica, anatomia funzionale (Prometheus), ipertrofia, forza, dimagrimento, corpo libero/calisthenics, mobilità, periodizzazione, prevenzione infortuni. Compiti: revisionare traduzioni e schede biomeccaniche, regole del generatore, schede prodotte; non fa diagnosi mediche. Conosce i percorsi del progetto e del riassunto anatomico; coordinamento con architetto/coder/design/risorse quando lavora con loro.

## 10. Decisioni prese dopo la revisione (scelte del costruttore, segnalate all'utente)
1. **Contenuti:** si tengono tutti i ~870 esercizi di free-exercise-db. Traduzione, `pattern`, `gruppo` e collegamento alla biomeccanica vengono assegnati automaticamente da Claude a lotti, con regole e verifica a campione. L'agente personal-trainer rivede le schede biomeccaniche, la mappa degli infortuni e un campione di traduzioni. Il Prometheus e il riassunto sono disponibili in locale.
2. **Immagini offline:** si salvano in cache quando le apri. Ci sono anche due pulsanti: "Scarica la mia scheda" e "Scarica tutto il catalogo" (download una tantum, con barra di avanzamento). Per non appesantirlo, il repo non contiene le immagini. Si usa la CDN jsDelivr, che non riceve dati personali.
3. **Backup:** file .zip (JSZip) con `dati.json` più le foto come file separati. C'è un'opzione "senza foto" per un backup leggero.
4. **Infortuni:** mappa prudente, che esclude ogni esercizio che carica in modo plausibile la zona indicata. Se restano pochi esercizi, il generatore usa alternative sicure dello stesso gruppo (macchine, isometrici, varianti a basso carico) e mostra un avviso. Non rifiuta mai di generare la scheda, ma ricorda di chiedere un parere a un professionista sanitario. La mappa va approvata dal personal-trainer.
5. **Cardio:** è un piccolo elenco curato in italiano: camminata in salita, cyclette, corsa, vogatore, ellittica, corda, HIIT e circuito a corpo libero. Nei giorni di pesi va in coda alla seduta (10–20 min); nei giorni senza pesi è una seduta a sé. Nel profilo ci sono il livello di attività (da cui il fattore TDEE) e un obiettivo di passi giornalieri (8–10k per chi vuole dimagrire).
6. **Mappa SVG:** disegnata da Claude, stilizzata e pulita, con regioni cliccabili che filtrano il catalogo.
7. **Andamento della scheda:** avanza per sedute completate, non a calendario, così le sedute saltate non "bruciano" settimane. Cambiare profilo o attrezzatura significa rigenerare la scheda, conservando lo storico. Ogni singolo esercizio si può sostituire a mano.
8. **Ordine di sviluppo:** (1) dati esercizi + catalogo + scheda esercizio; (2) profilo + calcoli + generatore; (3) modalità allenamento + registro; (4) progressi + foto; (5) backup + PWA offline; (6) pubblicazione. Tutto fa parte della prima versione.

## 11. Lasciato al costruttore
Struttura delle cartelle, componenti, palette e stile grafico (scuro, sportivo, leggibile in palestra), testi dell'interfaccia, dettagli della mappa infortuni→pattern, ordine di implementazione.

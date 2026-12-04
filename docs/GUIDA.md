# Guida: pubblicare e usare l'app Allenamento

Non serve saper programmare: segui i passi in ordine.

## 1. Indirizzo dell'app

L'app è già pubblicata: **https://simocia99.github.io/app-allenamento/**
Il codice è su https://github.com/simocia99/app-allenamento: ogni volta che si aggiorna il ramo `main`, GitHub ricontrolla i test e ripubblica l'app da solo (scheda **Actions**, 1-3 minuti).

## 2. Installare l'app sull'iPhone

1. Apri l'indirizzo con **Safari** (deve essere Safari).
2. Tocca **Condividi** (il quadrato con la freccia) → **Aggiungi alla schermata Home** → **Aggiungi**.
3. Da ora apri l'app dall'icona sulla Home, come una normale app.

## 2b. Installare l'app sul Mac (o su un PC)

1. Apri l'indirizzo con **Google Chrome**.
2. Clicca l'icona **Installa** a destra nella barra degli indirizzi (un monitor con una freccia) → **Installa**. In alternativa: menu ⋮ → **Trasmetti, salva e condividi** → **Installa pagina come app…** (il nome della voce cambia un po' tra versioni di Chrome).
3. L'app si apre in una finestra sua e la trovi in **Applicazioni → App di Chrome** e nel Launchpad; puoi trascinarla nel Dock. Funziona anche offline e si aggiorna da sola.
4. Su Android e su altri computer: stesso indirizzo, Chrome → Installa.

**I dati non si sincronizzano tra i dispositivi**: ognuno ha i suoi. Per spostarli usa il backup (Progressi → Backup → esporta su un dispositivo, **Importa backup** sull'altro).

## 3. Primo utilizzo

1. Apri **Profilo**, compila i dati e salva.
2. Vai in **Scheda** e genera la tua scheda.
3. Con il Wi-Fi attivo: **Profilo → Impostazioni e offline → Scarica la mia scheda per offline**. Così le immagini degli esercizi funzionano anche in palestra senza rete. (Il pulsante "Scarica tutto il catalogo" scarica circa 1700 immagini: usa il Wi-Fi.)

## 4. Backup (importante)

- Fai un backup regolare: **Progressi → Backup → Prepara backup completo**, poi **Condividi / Salva backup**: scegli **Salva su File** (iCloud Drive) o invialo a te stesso.
- Il backup "senza foto" è più leggero: importandolo, le foto già presenti sul telefono restano.
- Per ripristinare: **Progressi → Backup → Importa backup** e scegli il file .zip.

## 5. Attenzione ai dati su iPhone

iOS può cancellare i dati dei siti e delle app web che non usi per diverse settimane. Per questo il backup è fondamentale: se un giorno trovi l'app vuota, ripristina l'ultimo backup.

## 6. Aggiornare l'app

1. Dopo ogni modifica al codice: `git add -A`, `git commit -m "descrizione"`, `git push`.
2. GitHub ricostruisce e pubblica da solo (scheda Actions).
3. Sul telefono chiudi e riapri l'app (a volte due volte): si aggiorna automaticamente. I tuoi dati non vengono toccati.

## 7. Apple Watch: battito e calorie con un tocco

Crei una volta sola un Comando Rapido su iPhone: alla fine di ogni allenamento raccoglie battito, calorie e peso e li copia negli appunti. Poi li importi nell'app. (Stessa guida in **Profilo → Impostazioni → Guida al Comando Rapido**.) I nomi delle azioni possono variare leggermente con la versione di iOS.

1. App **Comandi Rapidi** → scheda **Automazione** → **+** → **Allenamento Apple Watch** → scegli **Termina** e **Qualsiasi allenamento** → **Esegui immediatamente** (su iOS meno recenti: disattiva "Chiedi prima di eseguire") → **Nuovo comando rapido vuoto**. Chiama il comando "Dati allenamento".
2. **Trova campioni di salute**: Tipo = Frequenza cardiaca, Data di inizio "è nelle ultime" 2 ore.
3. **Calcola statistiche** sui campioni: **Media** → rinomina la variabile "FC media". Ripeti per **Massimo** ("FC max") e **Minimo** ("FC min"). Per il numero di campioni aggiungi l'azione **Conta** (Conta: Elementi) sui campioni di frequenza cardiaca e rinominala "Campioni". Se chiede cosa usare, scegli la proprietà "Valore". Dopo ogni statistica aggiungi **Arrotonda numero** e dai il nome ("FC media", "FC max", "FC min") al risultato di Arrotonda numero: è quella variabile che va nell'azione Testo. Così medie e somme sono interi (un punto seguito da esattamente 3 cifre viene letto come separatore delle migliaia).
4. **Trova campioni di salute**: Energia attiva, ultime 2 ore → **Calcola statistiche** **Somma** → **Arrotonda numero** → rinomina "Kcal" il risultato arrotondato.
5. **Trova campioni di salute**: Peso, ordina per Data di inizio "Dal più recente", Limite 1 → "Peso". Il peso può risalire a settimane fa: per questo nel testo c'è anche la data del campione (`peso_data`, la "Data di inizio" del campione peso, formato ISO 8601).
6. Azione **Testo** esattamente così (al posto delle parentesi quadre metti le variabili), una voce per riga:
   ```
   ALLENAMENTO-WATCH v1
   fine=[Data attuale, formato ISO 8601]
   fc_media=[FC media]
   fc_max=[FC max]
   fc_min=[FC min]
   campioni=[Campioni]
   kcal=[Kcal]
   peso=[Peso]
   peso_data=[Peso: Data di inizio, formato ISO 8601]
   ```
7. **Copia negli appunti**.
8. **Mostra notifica**: "Dati pronti: apri l'app e tocca Importa".

**Uso:** dopo l'allenamento apri l'app, tocca **Importa dati dal Watch** e poi **Incolla** nella bolla di iOS.

**Limiti:** se l'allenamento è stato avviato con Siri l'automazione può non partire: esegui il Comando a mano dalla app Comandi Rapidi. I valori su finestra di 2 ore possono differire dall'app Fitness (informativi, non medici). I dati restano solo sul telefono.

**Se qualcosa non va:** esegui il Comando a mano dalla app Comandi Rapidi, poi tocca Importa nell'app. Con **Impostazioni → Prova importazione** controlli il formato.

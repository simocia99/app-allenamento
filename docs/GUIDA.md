# Guida: pubblicare e usare l'app Allenamento

Non serve saper programmare: segui i passi in ordine.

## 1. Pubblicare l'app su GitHub

1. Crea un account gratuito su https://github.com se non ce l'hai.
2. Crea un nuovo repository (pulsante "New"), dandogli un nome, per esempio `allenamento`.
   **Scegli "Public" (pubblico).** GitHub Pages sui repository privati richiede un piano a pagamento. Nessun dato personale è nel codice: i tuoi dati restano solo sul tuo telefono.
3. Dal Terminale, nella cartella del progetto, esegui (sostituisci `TUO-NOME` con il tuo nome utente GitHub):

   ```
   git remote add origin https://github.com/TUO-NOME/allenamento.git
   git branch -M main
   git push -u origin main
   ```
4. Su GitHub apri il repository → **Settings** → **Pages** → alla voce **Source** scegli **GitHub Actions**.
5. Vai nella scheda **Actions**: parte da solo il lavoro "Deploy su GitHub Pages". Quando diventa verde (1-3 minuti), l'indirizzo dell'app è `https://TUO-NOME.github.io/allenamento/`.
   **Se il primo lavoro fallisce al passo "configure-pages"**: vai in **Settings → Pages → Source** e scegli **GitHub Actions**, poi torna in **Actions**, apri il lavoro fallito e tocca **Re-run jobs**.

## 2. Installare l'app sull'iPhone

1. Apri l'indirizzo con **Safari** (deve essere Safari).
2. Tocca **Condividi** (il quadrato con la freccia) → **Aggiungi alla schermata Home** → **Aggiungi**.
3. Da ora apri l'app dall'icona sulla Home, come una normale app.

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

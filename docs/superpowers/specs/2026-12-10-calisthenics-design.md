# Calisthenics e skill – design

Data: 2026-12-10 · Approvato in chat dall'utente ("Approvo, procedi").

## Intento
L'utente vuole la sua scheda personalizzata anche a corpo libero: se sceglie il corpo libero devono prevalere gli esercizi di calisthenics (sbarra, parallele, paralleline, anelli). Se sceglie una skill da imparare (planche, front lever, verticale…), la scheda deve fargli fare la progressione giusta per il suo livello, le propedeutiche e gli esercizi di potenziamento che servono per arrivarci.

## Obiettivi
- Nuova dotazione nel profilo: **Sbarra**, **Parallele**, **Paralleline**, **Anelli** (oltre alle attuali).
- Con **Corpo libero** selezionato, nella scheda prevalgono gli esercizi di calisthenics (anche se è presente la palestra si preferiscono per spinte e tirate a corpo libero; senza palestra niente pesi/macchine).
- **Skill da imparare** (0, 1 o 2): planche, front lever, back lever, verticale, L-sit (fino al V-sit), muscle-up, bandiera, pistol squat.
- Per ogni skill una **scala di progressione** (es. front lever: tuck → advanced tuck → una gamba → straddle → completo), **propedeutiche** e **potenziamento**.
- **Test iniziale**: l'utente indica l'ultimo passo che tiene almeno 5 s (o le ripetizioni minime per le skill dinamiche).
- **Avanzamento automatico**: passo superato quando completa le serie obiettivo (isometrici 3 × 10–15 s; dinamici 3 × 3–5 rip puliti) → l'app propone il passo successivo; l'utente può confermare, rimandare o tornare indietro.
- Nella seduta il **blocco skill** viene per primo (a mente fresca), poi il resto della scheda normale secondo l'obiettivo.
- Alcune decine di **esercizi nuovi** con nome italiano e nome inglese d'uso comune, istruzioni, errori comuni, sicurezza, muscoli primari/secondari, zone a rischio.
- Per ogni esercizio nuovo una **figura anatomica disegnata** (SVG) nella posizione corretta, con i muscoli che lavorano evidenziati e, dove serve, i due momenti del movimento animati.
- Catalogo: sezione **Calisthenics** con le skill e la loro scala.

## Non obiettivi
- Nessun video, nessuna immagine presa dal web per i nuovi esercizi.
- Nessun conteggio automatico dei secondi con sensori; l'utente registra i secondi tenuti (il timer dell'app può aiutare).
- Nessun cambio ai dati su altri dispositivi (resta tutto locale).

## Anti-obiettivi
- Proporre una skill troppo avanzata rispetto al test (rischio infortuni a gomito/polso/spalla).
- Infortuni dichiarati ignorati: le zone escludono passi e propedeutiche come già avviene per gli altri esercizi, con avviso.
- Copiare testi da libri o siti: i contenuti sono scritti con parole proprie e controllati dall'agente personal trainer.

## Approcci considerati
| Approccio | Esito |
|---|---|
| Solo catalogo di skill da consultare | Scartato: l'utente vuole che entrino nella scheda |
| Programma calisthenics separato dalla scheda | Scartato: l'utente vuole una sola scheda personalizzata |
| **Skill come blocco dentro la scheda generata + dotazione calisthenics che fa prevalere questi esercizi** | **Scelto** |

Figure: foto dal web (licenze incerte, stili misti) scartate; **figura vettoriale parametrica** (manichino disegnato da angoli articolari, con muscoli colorati) scelta perché coerente, leggera, offline e riusabile per tutte le progressioni.

## Decisioni prese con l'utente
- Al massimo **2 skill** contemporanee (proposta accettata).
- Test con soglia 5 s; avanzamento con 3 serie all'obiettivo.

## Lasciato al costruttore
- Elenco preciso degli esercizi e dei passi per skill (controllato dall'agente personal trainer).
- Dosaggi: isometrici e dinamici secondo letteratura e pratica consolidata (citare le fonti in Fonti).
- Disegno del manichino e delle pose.

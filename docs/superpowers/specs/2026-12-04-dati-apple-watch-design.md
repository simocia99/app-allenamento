# Dati Apple Watch con un tocco – design breve

Data: 2026-12-04 · Approvato in chat dall'utente ("Sì, con un tocco").

## Intento
Dopo l'allenamento, i dati registrati dall'Apple Watch (battito, calorie attive) e il peso più recente dall'app Salute arrivano nell'app con un solo tocco, senza esportazioni manuali. La web app non può leggere direttamente Salute/Watch (limite di iOS), quindi un Comando Rapido fa da ponte.

## Approcci considerati
| Approccio | Esito |
|---|---|
| App nativa iPhone + watchOS (WatchConnectivity/HealthKit) | Scartato dall'utente: serve aggiornare macOS, Xcode, eventualmente 99 €/anno |
| Export manuale da Salute (zip XML) | Scartato: non automatico |
| **Comando Rapido automatico a fine allenamento Watch + importazione con un tocco dagli appunti** | **Scelto** |

## Flusso
1. Automazione personale di Comandi Rapidi: trigger "Allenamento Apple Watch" → "Termina", senza chiedere conferma.
2. Il comando cerca in Salute i campioni di frequenza cardiaca ed energia attiva delle ultime 2 ore e l'ultimo peso, compone un testo e lo copia negli appunti, poi mostra una notifica "Dati pronti: apri Allenamento e tocca Importa".
3. Nell'app, il pulsante "Importa dati dal Watch" legge gli appunti (navigator.clipboard.readText su tocco → bolla "Incolla" di iOS). Fallback: campo di testo dove incollare.

## Formato del testo (v1, tollerante)
```
ALLENAMENTO-WATCH v1
fine=2026-12-04T10:32:00+01:00
battito=72;80;95;131;...
kcal=1,2;3,4;...
peso=80,2
```
- Separatori valori: `;`, `,` seguito da spazio, o a capo. Decimali con virgola o punto. Unità ignorate ("bpm", "kcal", "kg", "count/min").
- Mancanza di `battito`/`kcal`/`peso` ammessa (si importa ciò che c'è). Senza intestazione `ALLENAMENTO-WATCH` → errore chiaro.

## Dati salvati
- `SedutaLog.watch?: { fcMedia:number; fcMax:number; fcMin:number; kcal:number; campioni:number; importatoIl:string; fine:string }` (campo opzionale non indicizzato, nessuna nuova versione Dexie).
- Abbinamento: la seduta completata più recente la cui `data` cade entro 4 ore prima/dopo `fine`; se nessuna → messaggio "Nessuna seduta registrata vicino a questo allenamento" e possibilità di scegliere la seduta da elenco.
- `peso` → nuova `Pesata` se diverso dall'ultima.
- Backup: il validatore accetta il campo opzionale.

## UI
- Home e schermata di fine allenamento: card "Hai finito con il Watch? Importa i dati" visibile per 12 ore dopo una seduta completata senza `watch`.
- Progressi: per le sedute con dati Watch, battito medio/max e calorie nello storico; grafico del battito medio nel tempo.
- Impostazioni: sezione "Apple Watch" con link alla guida `docs/COMANDO-WATCH.md` e "Prova importazione" (incolla un esempio).

## Note
- La media del battito su una finestra temporale può differire leggermente da quella mostrata dall'app Fitness.
- Dati solo sul dispositivo; nessuna rete.

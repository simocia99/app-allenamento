import { useState } from 'react'
import { Link } from 'react-router-dom'

const MODELLO = `ALLENAMENTO-WATCH v1
fine=[Data attuale, formato ISO 8601]
fc_media=[FC media]
fc_max=[FC max]
fc_min=[FC min]
campioni=[Campioni]
kcal=[Kcal]
peso=[Peso]
peso_data=[Peso: Data di inizio, formato ISO 8601]`

export default function GuidaWatch() {
  const [copia, setCopia] = useState('')
  async function copiaModello() {
    try {
      await navigator.clipboard.writeText(MODELLO)
      setCopia('Modello copiato.')
    } catch {
      setCopia('Copia non riuscita: seleziona il testo e copialo a mano')
    }
  }
  return (
    <section className="mx-auto max-w-[720px] pb-8">
      <h1 className="titolo-pagina">Dati dal <b>Watch</b></h1>
      <p className="mt-3 testo-2">Crei una volta sola un Comando Rapido su iPhone: alla fine di ogni allenamento raccoglie battito, calorie e peso e li copia negli appunti. Poi li importi qui con un tocco. I nomi delle azioni possono variare leggermente con la versione di iOS.</p>

      <ol className="mt-5 list-decimal space-y-4 pl-6 text-slate-800 marker:font-medium">
        <li>Apri l’app <b>Comandi Rapidi</b> → scheda <b>Automazione</b> → <b>+</b> → <b>Allenamento Apple Watch</b>. Scegli <b>Termina</b> e <b>Qualsiasi allenamento</b>, poi <b>Esegui immediatamente</b> (su iOS meno recenti: disattiva <b>Chiedi prima di eseguire</b>) e <b>Nuovo comando rapido vuoto</b>. Chiama il comando “Dati allenamento”.</li>
        <li>Aggiungi <b>Trova campioni di salute</b>: Tipo = <b>Frequenza cardiaca</b>, Data di inizio <b>è nelle ultime</b> 2 ore.</li>
        <li>Aggiungi <b>Calcola statistiche</b> sui campioni: <b>Media</b> e rinomina la variabile “FC media”. Ripeti per <b>Massimo</b> (“FC max”) e <b>Minimo</b> (“FC min”). Per il numero di campioni aggiungi l’azione <b>Conta</b> (Conta: Elementi) sui campioni di frequenza cardiaca e rinominala “Campioni”. Se chiede cosa usare, scegli la proprietà <b>Valore</b>. Dopo ogni statistica aggiungi <b>Arrotonda numero</b> e dai il nome (“FC media”, “FC max”, “FC min”) al risultato di <b>Arrotonda numero</b>: è quella variabile rinominata che va nell’azione Testo. Così medie e somme sono numeri interi (l’app legge un punto seguito da esattamente 3 cifre come separatore delle migliaia).</li>
        <li>Aggiungi <b>Trova campioni di salute</b>: <b>Energia attiva</b>, ultime 2 ore → <b>Calcola statistiche</b> <b>Somma</b> → <b>Arrotonda numero</b> → rinomina “Kcal” il risultato arrotondato.</li>
        <li>Aggiungi <b>Trova campioni di salute</b>: <b>Peso</b>, ordina per Data di inizio <b>Dal più recente</b>, Limite 1 → rinomina “Peso” il valore. Il peso può risalire a settimane fa: per questo nel testo va anche la data del campione (“Data di inizio” del peso).</li>
        <li>
          Aggiungi l’azione <b>Testo</b> esattamente così (al posto dei nomi tra parentesi quadre inserisci le variabili; per peso_data usa la data di inizio del campione peso in formato ISO 8601), una riga per voce:
          <pre className="vetro mt-2 overflow-x-auto rounded-2xl p-3 text-sm leading-relaxed text-slate-900" tabIndex={0} aria-label="Modello del testo">{MODELLO}</pre>
          <button type="button" className="btn-secondario mt-2" onClick={() => void copiaModello()}>Copia modello</button>
          {copia && <p role="status" className="mt-2 text-sm text-slate-800">{copia}</p>}
        </li>
        <li>Aggiungi <b>Copia negli appunti</b>.</li>
        <li>Aggiungi <b>Mostra notifica</b> con il testo “Dati pronti: apri l’app e tocca Importa”.</li>
      </ol>

      <h2 className="titolo-sezione mt-8">Come si usa</h2>
      <p className="mt-2 text-slate-800">Dopo l’allenamento apri l’app, tocca <b>Importa dati dal Watch</b> e poi <b>Incolla</b> nella bolla di iOS.</p>

      <h2 className="titolo-sezione mt-8">Limiti</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6 text-slate-800">
        <li>Se l’allenamento è stato avviato con Siri l’automazione può non partire: esegui il Comando a mano dalla app Comandi Rapidi.</li>
        <li>I valori sono calcolati su una finestra di 2 ore e possono differire da quelli dell’app Fitness. Sono informativi, non medici.</li>
        <li>I dati restano solo sul telefono.</li>
      </ul>

      <h2 className="titolo-sezione mt-8">Se qualcosa non va</h2>
      <p className="mt-2 text-slate-800">Esegui il Comando a mano dalla app Comandi Rapidi, poi torna qui e tocca Importa. Per controllare il formato usa <b>Prova importazione</b> in <Link to="/impostazioni" className="underline">Impostazioni</Link>.</p>
    </section>
  )
}

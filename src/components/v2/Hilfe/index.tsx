import type { ReactNode } from 'react';
import styles from './Hilfe.module.css';

const SEELSORGE = (
  <>
    telefonseelsorge, <a href="tel:08001110111">0800 111 0 111</a>
  </>
);
const KUMMER = (
  <>
    nummer gegen kummer, <a href="tel:116111">116 111</a>, montags bis samstags 14 bis 20 uhr
  </>
);

/**
 * Hilfe — wo man sofort jemanden erreicht. Ein Baustein für alle Stellen: überall
 * dieselben Worte, normale Schriftgröße und Nummern zum Antippen.
 */
export function Hilfe({
  anlass = 'wenn es dir gerade richtig schlecht geht',
  jung = false,
  className,
}: {
  anlass?: string;
  /** Auch die Nummer für Kinder und Jugendliche nennen. „zuerst“ im Abschnitt für unter 18. */
  jung?: boolean | 'zuerst';
  className?: string;
}) {
  let nummern: ReactNode;
  if (jung === 'zuerst') {
    nummern = (
      <>
        {KUMMER}. zu allen anderen zeiten: {SEELSORGE}. beides anonym und kostenlos.
      </>
    );
  } else {
    nummern = (
      <>
        {SEELSORGE}. anonym, kostenlos, rund um die uhr.
        {jung && <> für jüngere auch die {KUMMER}.</>}
      </>
    );
  }
  return (
    <p className={[styles.hilfe, className].filter(Boolean).join(' ')}>
      {anlass}: {nummern}
    </p>
  );
}

/**
 * Überall dort, wo jemand uns schreibt: Wir sind nicht immer da, andere schon.
 * Wer hier tippt, statt anzurufen, bekommt auch einen Weg zum Schreiben genannt.
 */
export function HilfeBeimSchreiben({ id }: { id?: string }) {
  return (
    <div id={id} className={styles.absaetze}>
      <p className={styles.hilfe}>
        bei uns ist nicht immer jemand da. bist du in akuter gefahr, ruf die{' '}
        <a href="tel:112">112</a>.
      </p>
      <Hilfe jung />
      <p className={styles.hilfe}>
        lieber schreiben? die telefonseelsorge hat auch mail und chat:{' '}
        <a href="https://online.telefonseelsorge.de">online.telefonseelsorge.de</a>. nach deinem
        namen fragt dort niemand, eine antwort kann ein paar tage dauern.
      </p>
    </div>
  );
}

const NUMMERN: ReadonlyArray<{ wer: string; nummer: string; wann: ReactNode }> = [
  {
    wer: 'telefonseelsorge',
    nummer: '0800 111 0 111',
    wann: (
      <>
        für jedes alter, anonym, rund um die uhr. besetzt? dann{' '}
        <a href="tel:08001110222">0800 111 0 222</a>.
      </>
    ),
  },
  {
    wer: 'nummer gegen kummer',
    nummer: '116 111',
    wann: 'für kinder und jugendliche, montags bis samstags 14 bis 20 uhr. sonst nimm die telefonseelsorge.',
  },
  { wer: 'notruf', nummer: '112', wann: 'bist du oder jemand anders in gefahr?' },
];

/**
 * Die Nummern groß und einzeln, für den Zettel im Kopf der Seite „hilfe“. Am Rechner stehen
 * sie nebeneinander, damit auch dort alle drei ohne Scrollen zu sehen sind.
 */
export function Nummern() {
  return (
    <ul className={styles.nummern} role="list" data-breit="">
      {NUMMERN.map(({ wer, nummer, wann }) => (
        <li key={nummer}>
          <h2 className={styles.wer}>{wer}</h2>
          <a href={`tel:${nummer.replaceAll(' ', '')}`} className={styles.zahl}>
            {nummer}
          </a>
          <p className={styles.wann}>{wann}</p>
        </li>
      ))}
    </ul>
  );
}

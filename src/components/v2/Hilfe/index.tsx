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
        <a href="https://online.telefonseelsorge.de">online.telefonseelsorge.de</a>. du bleibst
        anonym, eine antwort kann etwas dauern.
      </p>
    </div>
  );
}

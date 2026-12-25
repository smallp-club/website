import styles from './Hilfe.module.css';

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
  /** Auch die Nummer für Kinder und Jugendliche nennen. */
  jung?: boolean;
  className?: string;
}) {
  return (
    <p className={[styles.hilfe, className].filter(Boolean).join(' ')}>
      {anlass}: telefonseelsorge, <a href="tel:08001110111">0800 111 0 111</a>. anonym, kostenlos,
      rund um die uhr.
      {jung && (
        <>
          {' '}
          für jüngere auch die nummer gegen kummer, <a href="tel:116111">116 111</a>, montags bis
          samstags 14 bis 20 uhr.
        </>
      )}
    </p>
  );
}

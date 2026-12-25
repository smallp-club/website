import styles from './SuicideHelpStrip.module.css';

/**
 * Telefonseelsorge-Hinweis, nach einem Bericht und nach einem Kommentar.
 *
 * Brand-Doktrin (MEMBER_SECURITY.md §8a, finalisiert 2026-06-17): content-
 * getriggert (`hasSuicideFlag`), zurückhaltende Box auf vertieftem Papier,
 * KEIN alarmierendes Rot/Sienna. Trotz evangelisch/katholischer Trägerschaft
 * akzeptiert, weil etablierteste deutsche 24/7-Krisenintervention, säkular im
 * Beratungsauftreten, anonym + kostenlos.
 */
export function SuicideHelpStrip() {
  return (
    <aside className={styles.helpStrip} aria-label="hilfsangebot">
      <p className={styles.helpHeading}>falls du gerade jemanden brauchst:</p>
      <p className={styles.helpBody}>
        telefonseelsorge, <a href="tel:08001110111">0800 111 0 111</a>. anonym, kostenlos, rund um die
        uhr. lieber schreiben?{' '}
        <a href="https://online.telefonseelsorge.de" target="_blank" rel="noreferrer noopener">
          online.telefonseelsorge.de
        </a>
        .
      </p>
    </aside>
  );
}

import { Link } from '@/i18n/navigation';
import { Aushang } from '../Papier';
import { Poster } from './Poster';
import { anton } from './fonts';
import styles from './Plakat.module.css';

/**
 * Section 3: „bin ich normal?“. Zwei schwarze Plakate, 85 % und 55 %.
 * Quelle: Lever, Frederick & Peplau, Psychology of Men & Masculinity, 2006,
 * n = 52.031 (Primärquelle geprüft, siehe entscheidungen.md).
 *
 * Darunter ein drittes Plakat mit eigener Quelle: Lever hat nichts gemessen,
 * der Satz mit Kopf und Hose stützt sich auf Mondaini 2002 und Shamloul 2005.
 * Große und kleine Zeile nie trennen, „öfter“ ist nur zusammen belegt.
 *
 * Bewegung: Die Plakate kommen mit etwas Abstand und legen sich an (`Aushang`).
 * Reduced Motion: sie hängen sofort.
 */
export function Gap() {
  return (
    <section className={`${styles.gap} ${anton.variable}`} aria-labelledby="plakat-gap">
      <div className={styles.gapHead}>
        <h2 id="plakat-gap" className={styles.h2}>
          bin ich normal?
        </h2>
        <p className={styles.gapLead}>mit der frage bist du nicht allein.</p>
      </div>
      <p className="sr-only">
        85 % der frauen waren mit der penisgröße ihres partners zufrieden. 55 % der männer waren es
        mit ihrer eigenen.
      </p>
      <Aushang className={styles.gapRow} light={1.3}>
        <div className={styles.gapCell} aria-hidden="true">
          <Poster tone="ink" tilt={-1.4} className={styles.gapPoster} seed={51} ersatz="frauen">
            <span className={styles.gapNumber}>85&nbsp;%</span>
            <span className={styles.gapLabel}>
              der frauen waren mit der penisgröße ihres partners zufrieden.
            </span>
          </Poster>
        </div>

        <div className={styles.gapCell} aria-hidden="true">
          <Poster tone="ink" tilt={1.2} className={styles.gapPoster} seed={52} ersatz="maenner">
            <span className={`${styles.gapNumber} ${styles.gapNumberAct}`}>55&nbsp;%</span>
            <span className={`${styles.gapLabel} ${styles.gapLabelAct}`}>
              der männer mit ihrer eigenen.
            </span>
          </Poster>
        </div>
      </Aushang>
      <p className={styles.gapSource}>
        lever, frederick &amp; peplau, psychology of men &amp; masculinity, 2006, n = 52.031.
      </p>

      <Aushang className={styles.gapProof}>
        <Poster tone="paper" tilt={-0.6} className={styles.gapProofPoster} seed={57} ersatz="kopf">
          <p className={styles.gapLine}>die lücke sitzt öfter im kopf als in der hose.</p>
          <p className={styles.gapProofText}>
            159 männer gingen zum arzt, weil sie sich für zu klein hielten. gemessen galt in den
            studien keiner als zu klein. und wer klein ist, ist hier genauso richtig.
          </p>
          <p className={styles.gapProofSource}>
            mondaini et al., int j impot res, 2002, n = 67. shamloul, urology, 2005, n = 92. schlaff
            und gestreckt gemessen.
          </p>
        </Poster>
      </Aushang>
      <p className={styles.gapMore}>
        <Link href="/normal" className={styles.inlineLinkDark}>
          was normal ist, steht hier
        </Link>
      </p>
    </section>
  );
}

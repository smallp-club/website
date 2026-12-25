import styles from './PaperSkin.module.css';
import { sheetVars, type Seed } from './papier';

export interface PaperSkinProps {
  /** Bestimmt den Bogen. Jede Stelle bekommt ihren eigenen Wert, Listen zählen hoch. */
  seed: Seed;
  /** Glanz, der dem Zeiger folgt. Aus bei kleinen Zetteln. */
  sheen?: boolean;
}

/**
 * PaperSkin — das Material jedes Plakats und Zettels.
 *
 * Der Bogen selbst liegt unter dem Druck: Er übernimmt Farbe und Faser vom
 * Elternteil, hat aber einen Rand, der mit den Falten ein- und ausspringt.
 * Geknittertes Papier hat keine Linealkante. Das Material liegt als letztes Kind
 * ÜBER dem Druck, denn auf echtem Papier knittert die Farbe mit. Drei Ebenen:
 * 1. Knitter (Graustufen, overlay): zwölf verschiedene Papiere, Licht immer von
 *    oben links. Quellen: eigene Kleisterfotos und die Scans Paper003 und
 *    Paper005 von ambientCG (CC0).
 * 2. Abrieb: Papierfarbe scheint in winzigen Flecken durch die Druckfarbe.
 * 3. Kleisterglanz, der dem Zeiger folgt (Variablen --px/--py setzt PosterTouch).
 *
 * Was man antippt oder ausfüllt, ist kein Papier: Knöpfe und Felder liegen mit
 * z-index 4 über dieser Haut und bleiben glatt.
 *
 * Voraussetzung am Elternteil: `composes: paper from '…/PaperSkin.module.css'`
 * (Faser, Position, eigene Mischgruppe), eine Hintergrundfarbe (der Abrieb erbt
 * sie), kein `overflow: hidden` (schneidet den Rand gerade) und bei Plakaten
 * `data-poster`, damit PosterTouch den Glanz bewegen kann.
 */
export function PaperSkin({ seed, sheen = true }: PaperSkinProps) {
  return (
    <span className={styles.skin} style={sheetVars(seed)} aria-hidden="true">
      <span className={styles.sheet} />
      <span className={styles.wear} />
      <span className={styles.crease} />
      {sheen && <span className={styles.sheen} />}
      <span className={styles.edge} />
    </span>
  );
}

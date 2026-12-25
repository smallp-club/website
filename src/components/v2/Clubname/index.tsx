import type { CSSProperties } from 'react';
import styles from './Clubname.module.css';

/** Breite in em, gemessen an Chillax 600 und eher zu breit als zu schmal. */
export function breite(text: string): number {
  let em = 0;
  for (const b of text) {
    em +=
      b === 'm'
        ? 1
        : b === 'w'
          ? 0.87
          : 'ijlıł.,'.includes(b)
            ? 0.33
            : 'frt '.includes(b)
              ? 0.46
              : 0.63;
  }
  return Math.round(em * 100) / 100;
}

/** Ein Clubname steht immer in einer Zeile. Wird es eng, wird die Schrift kleiner.
 *  Wie viel Platz da ist, sagt `--platz` am Rahmen drumherum. */
export function Clubname({
  name,
  vor,
  nach = '',
}: {
  name: string;
  /** Text davor, der mit kleiner wird, etwa in einer Überschrift. */
  vor?: string;
  /** Satzzeichen, das am Namen klebt. */
  nach?: string;
}) {
  return (
    <span className={styles.passt} style={{ '--breite': breite(name + nach) } as CSSProperties}>
      {vor}
      <span className={styles.name}>
        {name}
        {nach}
      </span>
    </span>
  );
}

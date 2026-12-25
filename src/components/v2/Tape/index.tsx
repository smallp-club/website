import { random, toNumber, type Seed } from '../PaperSkin/papier';
import styles from './Tape.module.css';

/** Breite geteilt durch Höhe der sechs Streifen in /imagery/plakat/tape-N.webp */
const RATIO = [2.9, 3.57, 2.18, 4.06, 2.07, 1.76] as const;

/**
 * Tape — ein von Hand abgerissener Streifen Kreppband. Sechs echte Streifen
 * (ambientCG Tape005, CC0, hell umgefärbt), jeder sitzt etwas anders.
 * `className` nur für eine andere Position.
 */
export function Tape({ seed, className }: { seed: Seed; className?: string }) {
  const n = toNumber(seed);
  const r = random(n + 13);
  const k = n % RATIO.length;
  return (
    <span
      className={[styles.tape, className].filter(Boolean).join(' ')}
      style={
        {
          '--tape': `url('/imagery/plakat/tape-${k}.webp')`,
          '--tape-ratio': RATIO[k],
          '--tape-tilt': `${(r() * 9 - 5).toFixed(1)}deg`,
          '--tape-shift': `${Math.round(r() * 24 - 12)}%`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    />
  );
}

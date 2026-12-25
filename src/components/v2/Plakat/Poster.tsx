import type { ReactNode } from 'react';
import { PaperSkin } from '../PaperSkin';
import type { Seed } from '../PaperSkin/papier';
import styles from './Plakat.module.css';

export type PosterTone = 'act' | 'paper' | 'ink' | 'deep' | 'old';

export interface PosterProps {
  tone: PosterTone;
  children: ReactNode;
  className?: string;
  /** Leichte Schräglage in Grad, als CSS-Variable gesetzt. */
  tilt?: number;
  /** Bestimmt das Papier. Jedes Plakat bekommt seinen eigenen Wert. */
  seed: Seed;
  /** Name für die 3D-Fassung. Ist sie da, übernimmt sie das Bild und das HTML bleibt nur bedienbar. */
  ersatz?: string;
}

/**
 * Poster — ein gekleistertes Papierplakat.
 *
 * Die Box trägt Größe, Farbe, Schatten und Schräglage. Bogen, Rand und
 * Material kommen aus PaperSkin. Die Schräglage läuft über eine Custom Property.
 */
export function Poster({ tone, children, className, tilt = 0, seed, ersatz }: PosterProps) {
  const cls = [styles.poster, styles[`poster_${tone}`], className].filter(Boolean).join(' ');
  return (
    <div
      className={cls}
      data-poster=""
      data-papier-ersatz={ersatz}
      style={{ '--tilt': `${tilt}deg` } as React.CSSProperties}
    >
      {children}
      <PaperSkin seed={seed} />
    </div>
  );
}

/**
 * MitGliedKarte: A6 quer (148×105 mm) zum Ausdrucken, dasselbe Motiv wie die Karte für
 * Story und Status (components/v2/Karte), hier in HTML, damit der Druck scharf ist.
 *
 * Doktrin (MEMBER_CONCEPT.md §4 Säule 6): kein QR, keine Nummer, keine Klasse.
 */

import type { CSSProperties } from 'react';
import { PaperSkin } from '@/components/v2/PaperSkin';
import { sheetVars } from '@/components/v2/PaperSkin/papier';
import { INSTAGRAM } from '@/lib/seo';
import styles from './MitGliedKarte.module.css';

interface MitGliedKarteProps {
  pseudonym: string;
  /** Bereits formatiertes Beitritts-Datum (de-DE long form). */
  joinedDate: string;
}

export function MitGliedKarte({ pseudonym, joinedDate }: MitGliedKarteProps) {
  return (
    <article
      className={styles.card}
      data-poster=""
      aria-label="mit-glied-karte"
      style={{ '--zeichen': pseudonym.length + 1 } as CSSProperties}
    >
      <PaperSkin seed={pseudonym} />
      <div className={styles.schnitt} style={sheetVars(pseudonym)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/smallpclub-mark-deep.svg"
          alt=""
          className={styles.mark}
          aria-hidden="true"
        />
        <p className={styles.statement}>
          mit-glied.
          <br />
          <span className={styles.ganz}>auch ohne-glied.</span>
        </p>
        <p className={styles.name}>
          {pseudonym}.
          <PaperSkin seed={`${pseudonym}-streifen`} sheen={false} />
        </p>
        <p className={styles.seit}>
          seit {joinedDate.toLowerCase()}.
          <PaperSkin seed={`${pseudonym}-zettel`} sheen={false} />
        </p>
        <p className={styles.adresse}>
          <span>{INSTAGRAM}</span>
          <span>smallp.club</span>
        </p>
      </div>
    </article>
  );
}

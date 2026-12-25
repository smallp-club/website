'use client';

import { useState } from 'react';
import { Button } from '@/components/primitives/Button';
import { SITE_URL } from '@/lib/seo';
import { linkTeilen, type TeilenStand } from '@/lib/teilen';
import styles from './Weitergeben.module.css';

/**
 * Eine Seite an jemanden schicken. Mitgeschickt wird nur die Adresse, kein Satz
 * dazu: Was drinsteht, soll niemand auf einem fremden Sperrbildschirm lesen.
 */
export function Weitergeben({ pfad, label }: { pfad: `/${string}`; label: string }) {
  const [stand, setStand] = useState<TeilenStand>('');
  const url = SITE_URL + pfad;
  return (
    <div className={styles.weitergeben}>
      <Button variant="ghost" onClick={async () => setStand(await linkTeilen({ url }))}>
        {label}
      </Button>
      <p className={styles.stand} role="status">
        {stand === 'kopiert' && 'link kopiert.'}
        {stand === 'ging-nicht' && (
          <>
            hat nicht geklappt. kopier den link hier:{' '}
            <span className={styles.link}>{url.replace('https://', '')}</span>
          </>
        )}
      </p>
    </div>
  );
}

'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { Zustimmung } from '@/components/v2/Zustimmung';
import { angabenAus, type Angaben } from '@/lib/members/zustimmung';
import { zustimmenAction } from './actions';
import { initialEigenerBerichtState } from './eigener-types';
import styles from '../erfahrungen.module.css';

/**
 * Die Frage an einem wartenden Bericht von vor der Zustimmung. Nach dem Ja bleibt die Bestätigung
 * stehen, auch wenn die Seite dahinter schon neu geladen ist.
 */
export function Nachfrage({ storyId, offen }: { storyId: string; offen: boolean }) {
  const [state, action] = useActionState(zustimmenAction, initialEigenerBerichtState);
  const [zuletzt, setZuletzt] = useState<Angaben>();
  const danke = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === 'success') danke.current?.focus();
  }, [state]);

  if (state.status === 'success') {
    return (
      <p ref={danke} role="status" tabIndex={-1} className={styles.danke}>
        danke. dein ja ist gespeichert.
      </p>
    );
  }
  if (!offen) return null;
  return (
    <form
      action={action}
      className={styles.formular}
      noValidate
      onSubmit={(e) => setZuletzt(angabenAus(new FormData(e.currentTarget)))}
    >
      <input type="hidden" name="story_id" value={storyId} />
      <Zustimmung
        art="bericht"
        fehler={state.status === 'error' ? state.zustimmung : undefined}
        zuletzt={zuletzt}
      />
      {state.status === 'error' && state.message && (
        <p className={styles.fehler} role="alert">
          {state.message}
        </p>
      )}
      <SubmitButton variant="accent">zustimmen</SubmitButton>
    </form>
  );
}

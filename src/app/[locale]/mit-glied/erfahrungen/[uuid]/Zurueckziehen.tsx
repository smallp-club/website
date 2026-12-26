'use client';

import { useActionState, type ReactNode } from 'react';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { Aufklappen } from '@/components/v2/Aufklappen';
import { zurueckziehenAction } from './actions';
import { initialEigenerBerichtState } from './eigener-types';
import styles from '../erfahrungen.module.css';

/** Erst aufklappen und lesen, was passiert, dann der Knopf. Danach ist der Bericht weg. */
export function Zurueckziehen({ storyId, children }: { storyId: string; children: ReactNode }) {
  const [state, action] = useActionState(zurueckziehenAction, initialEigenerBerichtState);
  return (
    <Aufklappen titel="bericht zurückziehen">
      {children}
      <form action={action} className={styles.formular}>
        <input type="hidden" name="story_id" value={storyId} />
        {state.status === 'error' && (
          <p className={styles.fehler} role="alert">
            {state.message}
          </p>
        )}
        <SubmitButton variant="destructive">ja, zurückziehen</SubmitButton>
      </form>
    </Aufklappen>
  );
}

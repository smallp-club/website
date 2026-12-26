'use client';

import { useActionState, useEffect, useRef } from 'react';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { Aufklappen } from '@/components/v2/Aufklappen';
import { initialRuecknahmeState, type RuecknahmeState } from './konto-types';
import styles from './eingang.module.css';

export interface ZustimmungZeileProps {
  /** Tag der Zustimmung, schon lesbar. `null`: nie zugestimmt oder zurückgenommen. */
  seit: string | null;
  /** Eigene Kommentare und Reaktionen. `null`, wenn die Datenbank gerade nicht antwortet. */
  anzahl: number | null;
  action: (prev: RuecknahmeState, formData: FormData) => Promise<RuecknahmeState>;
}

/**
 * Zustimmung zu Kommentaren und Reaktionen, mit dem Weg zurück. Die Zeile steht nur da, wenn es
 * etwas zurückzunehmen gibt, und bleibt danach mit der Bestätigung stehen.
 */
export function ZustimmungZeile({ seit, anzahl, action }: ZustimmungZeileProps) {
  const [state, formAction] = useActionState(action, initialRuecknahmeState);
  const fertig = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === 'success') fertig.current?.focus();
  }, [state]);

  const leer = !seit && anzahl === 0;
  if (leer && state.status !== 'success') return null;
  return (
    <div className={styles.kontoRow} data-oben="">
      <dt>kommentare und reaktionen</dt>
      <dd>
        {leer ? (
          <p ref={fertig} role="status" tabIndex={-1} className={styles.ruecknahmeFertig}>
            zurückgenommen. deine kommentare und reaktionen sind gelöscht.
          </p>
        ) : (
          <>
            <span>{seit ? `zugestimmt am ${seit}` : 'von früher, da haben wir noch nicht gefragt'}</span>
            <div className={styles.ruecknahme}>
              <Aufklappen titel={seit ? 'alle löschen, zustimmung zurücknehmen' : 'alle löschen'} inZeile>
                <p>
                  dann löschen wir sofort alle deine kommentare und reaktionen. zurückholen können
                  wir sie nicht. deine berichte bleiben, die ziehst du einzeln zurück.
                  {seit && ' vor der nächsten reaktion oder dem nächsten kommentar fragen wir dich wieder.'}
                </p>
                <form action={formAction}>
                  {state.status === 'error' && (
                    <p className={styles.ruecknahmeFehler} role="alert">
                      {state.message}
                    </p>
                  )}
                  <SubmitButton variant="destructive">ja, alle löschen</SubmitButton>
                </form>
              </Aufklappen>
            </div>
          </>
        )}
      </dd>
    </div>
  );
}

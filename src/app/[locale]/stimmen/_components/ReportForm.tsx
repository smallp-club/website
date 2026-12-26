'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { Mail } from '@/components/v2/Mail';
import { MACHER, MELDUNG_PER_MAIL } from '@/content/macher';
import { reportCommentAction, reportStoryAction } from '../actions';
import { initialReportFormState, type ReportFormState } from '../report-types';
import styles from './ReportForm.module.css';

interface ReportFormProps {
  was: 'bericht' | 'kommentar';
  id: string;
  /** Nur bei Berichten. Kommentare meldet man mit Login. */
  turnstileSiteKey?: string;
}

/**
 * Report-Form unter jedem Bericht und unter jedem Kommentar von anderen.
 *
 * Brand-Doktrin (MEMBER_SECURITY.md §5): dezenter Link, kein roter
 * „Melden"-Button, keine Alarmstimmung. Klick öffnet inline ein
 * minimales Textarea-Feld + Submit. Nach Submit ruhige Bestätigung.
 */
export function ReportForm({ was, id, turnstileSiteKey }: ReportFormProps) {
  const [state, formAction, pending] = useActionState<ReportFormState, FormData>(
    was === 'bericht' ? reportStoryAction : reportCommentAction,
    initialReportFormState,
  );
  const [open, setOpen] = useState(false);
  /** React leert das Formular nach dem Absenden, bei einem Fehler soll der Text noch dastehen. */
  const [zuletzt, setZuletzt] = useState('');
  const start = useRef<HTMLButtonElement>(null);
  const feld = useRef<HTMLTextAreaElement>(null);
  const danke = useRef<HTMLParagraphElement>(null);
  const warOffen = useRef(false);

  // Der Knopf, auf dem der Fokus lag, ist jeweils weg.
  useEffect(() => {
    if (open) feld.current?.focus();
    else if (warOffen.current) start.current?.focus();
    warOffen.current = open;
  }, [open]);
  useEffect(() => {
    if (state.status === 'success') danke.current?.focus();
  }, [state]);

  if (state.status === 'success') {
    return (
      <p ref={danke} tabIndex={-1} className={styles.confirm} role="status">
        danke, {MACHER} schaut es sich an.
      </p>
    );
  }

  if (!open) {
    return (
      <button ref={start} type="button" className={styles.trigger} onClick={() => setOpen(true)}>
        diesen {was} melden
      </button>
    );
  }

  const feldId = `reason-${id}`;
  return (
    <>
      {turnstileSiteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          async
          defer
        />
      )}
      <form
        action={formAction}
        className={styles.form}
        onSubmit={(e) => setZuletzt(String(new FormData(e.currentTarget).get('reason') ?? ''))}
      >
        <input type="hidden" name={was === 'bericht' ? 'story_id' : 'comment_id'} value={id} />
        <label htmlFor={feldId} className={styles.label}>
          was passt nicht? (optional, hilft uns einzuschätzen)
        </label>
        <textarea
          ref={feld}
          id={feldId}
          name="reason"
          rows={2}
          maxLength={500}
          defaultValue={zuletzt}
          className={styles.textarea}
          aria-describedby={`${feldId}-hinweis`}
        />
        <p id={`${feldId}-hinweis`} className={styles.hinweis}>
          {/* Eigener Tab, sonst ist weg, was gerade im Formular steht. */}
          wer ihn geschrieben hat, erfährt nicht, dass du es warst. was hier nicht erscheint, steht in
          den{' '}
          <a href="/hausregeln" target="_blank" rel="noopener">
            hausregeln
          </a>
          .{' '}
          {was === 'bericht'
            ? 'wir speichern deine begründung, falls du eine schreibst, und einen prüfwert deiner ip-adresse.'
            : 'wir speichern deine begründung, falls du eine schreibst, aber nicht, dass sie von dir kommt.'}{' '}
          mehr im{' '}
          <a href="/datenschutz" target="_blank" rel="noopener">
            datenschutz
          </a>
          .
          {MELDUNG_PER_MAIL && (
            <>
              {' '}
              willst du eine antwort, melde ihn lieber per mail:{' '}
              <a href="mailto:hello@smallp.club">
                <Mail an="hello" />
              </a>
              .
            </>
          )}
        </p>
        {turnstileSiteKey && (
          <div
            className="cf-turnstile"
            data-sitekey={turnstileSiteKey}
            data-theme="light"
            data-size="flexible"
          />
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancel}
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            abbrechen
          </button>
          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? 'einen moment' : 'melden'}
          </button>
        </div>
        {state.status === 'error' && (
          <p className={styles.error} role="alert">
            {state.message}
          </p>
        )}
      </form>
    </>
  );
}

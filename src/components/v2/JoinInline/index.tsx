'use client';

import { useActionState, useCallback, useEffect, useId, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { requestMagicLink } from '@/app/[locale]/mit-glied/actions';
import { initialAuthFormState, type AuthFormState } from '@/app/[locale]/mit-glied/auth-types';
import { isValidEmail, normalizeEmail } from '@/lib/email-validation';
import { useClubname } from './clubname';
import styles from './JoinInline.module.css';

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (idOrEl?: string | HTMLElement) => void;
};

/** Eigener Zugriff statt `declare global`, kollidiert sonst mit MagicLinkForm. */
const ts = (): TurnstileApi | undefined =>
  typeof window === 'undefined'
    ? undefined
    : (window as unknown as { turnstile?: TurnstileApi }).turnstile;

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** Lädt das Turnstile-Skript genau einmal pro Seite. */
function loadTurnstile(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (ts()) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>('script[data-v2-turnstile]');
  if (existing) {
    return new Promise((res) => existing.addEventListener('load', () => res(), { once: true }));
  }
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = TURNSTILE_SRC;
    s.async = true;
    s.dataset.v2Turnstile = '';
    s.onload = () => res();
    s.onerror = () => {
      s.remove();
      rej(new Error('turnstile'));
    };
    document.head.appendChild(s);
  });
}

/** `aus`: noch nicht gebraucht, `laeuft`: prüft gerade, `da`: Token liegt vor, `kaputt`: lädt nicht. */
type Bot = 'aus' | 'laeuft' | 'da' | 'kaputt';

const LEER = 'da fehlt noch deine mail.';
const FALSCH = 'da stimmt was nicht. eine mail-adresse sieht so aus: du@beispiel.de';
const KAPUTT =
  'die bot-prüfung lädt nicht. lad die seite neu oder schalte kurz deinen blocker aus. sonst schreib an hello@smallp.club.';

export interface JoinInlineProps {
  /** Turnstile Site-Key (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`). Ohne Key kein Bot-Check (Dev). */
  turnstileSiteKey?: string;
  /** Untergrund. `dark` für dunkle Flächen, `light` für Papier und helle Wand. */
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * JoinInline: das eine Feld für Beitritt und Wiederkommen (Magic-Link).
 *
 * Gleiche Server-Action wie immer (`requestMagicLink`), gleiche Sicherheitskette.
 * Turnstile lädt erst, wenn jemand ins Mailfeld geht. Ob überhaupt etwas im Feld
 * steht, sagt das Formular sofort und wartet dafür nicht auf die Bot-Prüfung.
 * Wer drückt, solange sie noch läuft, muss nicht noch einmal drücken.
 */
export function JoinInline({ turnstileSiteKey, tone = 'light', className }: JoinInlineProps) {
  const [state, formAction] = useActionState<AuthFormState, FormData>(
    requestMagicLink,
    initialAuthFormState,
  );
  const club = useClubname();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [bot, setBot] = useState<Bot>(turnstileSiteKey ? 'aus' : 'da');
  /** Gedrückt, bevor die Bot-Prüfung fertig war. */
  const [waiting, setWaiting] = useState(false);
  /** Was zuletzt abging. React leert das Formular danach, bei einem Fehler soll es noch dastehen. */
  const [zuletzt, setZuletzt] = useState({ mail: '', post: false });
  /** Was hier im Browser aufgefallen ist. Der Server prüft alles noch einmal. */
  const [slip, setSlip] = useState<string | null>(null);

  const arm = useCallback(() => {
    if (!turnstileSiteKey || bot === 'laeuft' || bot === 'da') return;
    setBot('laeuft');
    loadTurnstile()
      .then(() => {
        const api = ts();
        if (!widgetRef.current || !api) return;
        if (widgetId.current) return api.reset(widgetId.current);
        widgetId.current = api.render(widgetRef.current, {
          sitekey: turnstileSiteKey,
          theme: tone === 'dark' ? 'dark' : 'light',
          size: 'flexible',
          language: 'de',
          // Den Kasten sieht nur, wer wirklich etwas anklicken muss.
          appearance: 'interaction-only',
          callback: () => setBot('da'),
          'expired-callback': () => setBot('laeuft'),
          'error-callback': () => setBot('kaputt'),
        });
      })
      .catch(() => setBot('kaputt'));
  }, [bot, tone, turnstileSiteKey]);

  // Lädt die Prüfung nicht, bleibt die Meldung stehen, bis jemand wieder abschickt. Sonst
  // verschwindet sie bei jedem Tippen und schiebt das Formular unter dem Finger weg.
  const warm = () => {
    if (bot === 'aus') arm();
  };

  const setSent = club?.setSent;
  useEffect(() => setSent?.(state.status === 'success' ? state : null), [state, setSent]);

  // Das Token gilt nur einmal: nach einem Fehler vom Server ein frisches holen.
  useEffect(() => {
    if (state.status !== 'error') return;
    field.current?.focus();
    if (widgetId.current && ts()) {
      setBot('laeuft');
      ts()!.reset(widgetId.current);
    }
  }, [state]);

  // Die Prüfung ist durch und jemand wartet schon: jetzt abschicken.
  useEffect(() => {
    if (!waiting) return;
    if (bot === 'da') {
      setWaiting(false);
      form.current?.requestSubmit();
    } else if (bot === 'kaputt') setWaiting(false);
  }, [bot, waiting]);

  const rootClass = [styles.root, styles[tone], className].filter(Boolean).join(' ');

  if (state.status === 'success') {
    return (
      <div className={rootClass}>
        <div className={styles.success} role="status" aria-live="polite">
          <p className={styles.successTitle}>link ist raus.</p>
          <p className={styles.successBody}>
            an <strong>{state.email}</strong>. einmal klicken, dann bist du drin. der link gilt eine
            stunde. nichts da? schau im werbe-ordner nach.
          </p>
        </div>
      </div>
    );
  }

  const error =
    slip ?? (bot === 'kaputt' ? KAPUTT : state.status === 'error' ? state.message : undefined);
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;

  return (
    <div className={rootClass}>
      <form
        ref={form}
        action={formAction}
        className={styles.form}
        noValidate
        onFocus={warm}
        onPointerDown={warm}
        onSubmit={(e) => {
          const mail = normalizeEmail(field.current?.value ?? '');
          const wrong = !mail ? LEER : isValidEmail(mail) ? null : FALSCH;
          setSlip(wrong);
          if (!wrong && bot === 'da') {
            const post = new FormData(e.currentTarget).has('newsletter');
            return setZuletzt({ mail, post });
          }
          e.preventDefault();
          if (wrong) return field.current?.focus();
          arm();
          setWaiting(true);
        }}
      >
        <label htmlFor={`${id}-mail`} className={styles.label}>
          deine mail
        </label>
        <div className={styles.row} data-wrong={error ? '' : undefined}>
          <input
            ref={field}
            id={`${id}-mail`}
            className={styles.input}
            type="email"
            name="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="du@beispiel.de"
            defaultValue={zuletzt.mail}
            aria-describedby={error ? `${errId} ${hintId}` : hintId}
            aria-invalid={error ? true : undefined}
            onChange={() => slip && setSlip(null)}
          />
          <Submit waiting={waiting} />
        </div>

        {error && (
          <p id={errId} className={styles.error} role="alert">
            {error}
          </p>
        )}
        {turnstileSiteKey && <div ref={widgetRef} className={styles.turnstile} />}

        <p id={hintId} className={styles.hint}>
          {club?.name ? (
            <>
              neu hier? dann legen wir dir <strong>{club.name}</strong> zurück, wenn er noch frei
              ist. schon dabei? gleiches feld, dein name bleibt.
            </>
          ) : (
            'eine mail, ein link, kein passwort. schon dabei? gleiches feld.'
          )}
        </p>
        {club?.name && <input type="hidden" name="clubname" value={club.name} />}

        <label className={styles.check}>
          <input
            type="checkbox"
            name="newsletter"
            className={styles.checkInput}
            defaultChecked={zuletzt.post}
          />
          <span>ich will auch post, wenn es etwas zu sagen gibt, und bin mindestens 16.</span>
        </label>

        <p className={styles.hint}>
          mit-glied wirst du auch ohne häkchen. was mit deiner mail-adresse passiert, steht im{' '}
          <a href="/datenschutz">datenschutz</a>.
        </p>

        <p className={styles.srOnly} role="status" aria-live="polite">
          {waiting ? 'die bot-prüfung läuft noch. danach geht der link von selbst raus.' : ''}
        </p>
      </form>
    </div>
  );
}

function Submit({ waiting }: { waiting: boolean }) {
  const { pending } = useFormStatus();
  const busy = pending || waiting;
  return (
    <button
      type="submit"
      className={styles.submit}
      disabled={pending}
      aria-busy={busy || undefined}
    >
      {/* Beide Texte liegen übereinander, damit der Knopf nicht breiter oder schmaler wird. */}
      <span className={styles.submitText} data-off={busy || undefined}>
        link schicken
      </span>
      <span className={styles.submitText} data-off={!busy || undefined} aria-hidden={!busy}>
        einen moment
      </span>
    </button>
  );
}

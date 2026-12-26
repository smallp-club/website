'use client';

import { useActionState, useId, useState } from 'react';
import { useFormStatus } from 'react-dom';
import Link from 'next/link';
import { Chapter, Note, pageStyles } from '@/components/v2/Page';
import { submitStoryAction } from '../actions';
import {
  initialStoryFormState,
  PROMPT_OPTIONS,
  AGE_OPTIONS,
  STORY_BODY_MIN,
  STORY_BODY_MAX,
  CONFIRM_VOICE,
  type StoryFormState,
} from '../story-types';
import { SuicideHelpStrip } from '@/app/[locale]/_components/SuicideHelpStrip';
import { HilfeBeimSchreiben } from '@/components/v2/Hilfe';
import { PaperSkin } from '@/components/v2/PaperSkin';
import { Tape } from '@/components/v2/Tape';
import { Zustimmung } from '@/components/v2/Zustimmung';
import { angabenAus, type Angaben, type ZustimmungsFehler } from '@/lib/members/zustimmung';
import styles from './StoryForm.module.css';
import { Clubname } from '@/components/v2/Clubname';
import { MACHER } from '@/content/macher';

interface StoryFormProps {
  /** Vorausgewählter Satzanfang (aus ?prompt=, bereits validiert). */
  initialPrompt?: string;
  pseudonym: string;
}

/**
 * StoryForm — Erfahrungsbericht einreichen (V2-Plakat-Sprache).
 *
 * Die fünf Satzanfänge liegen als Zettel mit Klebeband auf dem Papier, der
 * gewählte wird gerade gerückt und bekommt türkises Band. Logik, Feldnamen,
 * Moderation und Telefonseelsorge-Strip sind unverändert.
 */
export function StoryForm({ pseudonym, initialPrompt }: StoryFormProps) {
  const [state, formAction] = useActionState<StoryFormState, FormData>(
    submitStoryAction,
    initialStoryFormState,
  );

  if (state.status === 'success') {
    const voice = CONFIRM_VOICE[state.promptKey];
    return (
      <Chapter id="eingereicht" eyebrow="eingereicht" title={voice.heading}>
        <p>{voice.body}</p>
        <Note>
          {MACHER} vom club liest ihn, das kann ein paar tage dauern. kommt er durch, steht er unter
          „stimmen“, mit deinem clubnamen darunter. zurückziehen kannst du deinen
          bericht jederzeit unter{' '}
          <Link href="/mit-glied/erfahrungen" className={pageStyles.link}>
            deine berichte
          </Link>
          .
        </Note>

        {state.showSuicideStrip && <SuicideHelpStrip />}

        <div className={styles.actions}>
          <a href="/mit-glied/erfahrungen/neu" className={styles.ghost}>
            noch einen schreiben
          </a>
          <a href="/mit-glied/eingang" className={styles.submit}>
            zur übersicht
          </a>
        </div>
      </Chapter>
    );
  }

  const errorMessage = state.status === 'error' ? state.message : undefined;
  return (
    <StoryFormBody
      pseudonym={pseudonym}
      initialPrompt={initialPrompt}
      formAction={formAction}
      errorMessage={errorMessage}
      zustimmungFehler={state.status === 'error' ? state.zustimmung : undefined}
    />
  );
}

interface StoryFormBodyProps {
  pseudonym: string;
  initialPrompt?: string;
  formAction: (formData: FormData) => void;
  errorMessage?: string;
  zustimmungFehler?: ZustimmungsFehler;
}

/** Absenden mit ruhigem Label-Wechsel während des Sendens, kein Spinner. */
function SubmitPill() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={styles.submit}
      disabled={pending}
      aria-busy={pending || undefined}
    >
      {pending ? 'einen moment' : 'bericht einreichen'}
    </button>
  );
}

function StoryFormBody({
  pseudonym,
  initialPrompt,
  formAction,
  errorMessage,
  zustimmungFehler,
}: StoryFormBodyProps) {
  const [bodyLength, setBodyLength] = useState(0);
  /** Was zuletzt abging. React leert das Formular danach, bei einem Fehler soll es noch dastehen. */
  const [zuletzt, setZuletzt] = useState<{
    body: string;
    prompt?: string;
    alter: string;
    angaben?: Angaben;
  }>({ body: '', prompt: initialPrompt, alter: 'none' });
  const promptGroupId = useId();
  const ageGroupId = useId();
  const bodyId = useId();
  const helperId = `${bodyId}-helper`;
  const errorId = `${bodyId}-error`;
  const counterId = `${bodyId}-counter`;

  const counterTone =
    bodyLength === 0
      ? 'idle'
      : bodyLength < STORY_BODY_MIN
        ? 'low'
        : bodyLength > STORY_BODY_MAX
          ? 'high'
          : 'ok';

  const describedBy = [errorMessage ? errorId : helperId, counterId].join(' ');

  return (
    <Chapter eyebrow="dein bericht">
      <p>
        dein clubname{' '}
        <strong>
          <Clubname name={pseudonym} />
        </strong>{' '}
        steht unter dem bericht. deine mail-adresse sieht kein anderes mit-glied und kein besucher.
        bei uns hängt der bericht an deinem konto. mehr im <a href="/datenschutz">datenschutz</a>.
        was hier nicht erscheint, steht in den{' '}
        {/* Eigener Tab, sonst ist weg, was gerade im Formular steht. */}
        <a href="/hausregeln" target="_blank" rel="noopener">
          hausregeln
        </a>
        .
      </p>

      <form
        action={formAction}
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          const daten = new FormData(e.currentTarget);
          setZuletzt({
            body: String(daten.get('body') ?? ''),
            prompt: daten.get('prompt_key')?.toString(),
            alter: String(daten.get('age_range') ?? 'none'),
            angaben: angabenAus(daten),
          });
        }}
      >
        {/* Prompt-Auswahl: fünf Zettel */}
        <fieldset className={styles.fieldset} aria-labelledby={`${promptGroupId}-legend`}>
          <legend id={`${promptGroupId}-legend`} className={styles.legend}>
            <span className={styles.legendEyebrow}>prompt</span>
            <span className={styles.legendHeading}>welcher passt heute?</span>
          </legend>
          <div className={styles.notes}>
            {PROMPT_OPTIONS.map((p, i) => (
              <label key={p.key} className={styles.note}>
                <Tape seed={i + 3} />
                <input
                  type="radio"
                  name="prompt_key"
                  value={p.key}
                  defaultChecked={p.key === zuletzt.prompt}
                  required
                  className={styles.radio}
                />
                <span className={styles.noteText}>{p.label}</span>
                <PaperSkin seed={161 + i} sheen={false} />
              </label>
            ))}
          </div>
        </fieldset>

        {/* Textarea */}
        <div className={styles.field}>
          <label htmlFor={bodyId} className={styles.label}>
            dein text
          </label>
          <textarea
            id={bodyId}
            name="body"
            rows={10}
            minLength={STORY_BODY_MIN}
            maxLength={STORY_BODY_MAX}
            required
            aria-required="true"
            aria-invalid={errorMessage ? true : undefined}
            aria-describedby={describedBy}
            defaultValue={zuletzt.body}
            onChange={(e) => setBodyLength(e.target.value.length)}
            className={styles.textarea}
          />
          {errorMessage ? (
            <p id={errorId} className={styles.error} role="alert">
              <span className={styles.errorPrefix}>hinweis.</span> {errorMessage}
            </p>
          ) : (
            <p id={helperId} className={styles.helper}>
              80 bis 1500 zeichen. schreib so, wie du sprichst.
            </p>
          )}
          <p id={counterId} className={styles.counter} data-counter-tone={counterTone}>
            {bodyLength} / {STORY_BODY_MAX} zeichen
            {counterTone === 'low' && bodyLength > 0 && (
              <> · noch {STORY_BODY_MIN - bodyLength} bis minimum</>
            )}
          </p>
        </div>

        {/* Alter optional */}
        <fieldset className={styles.fieldset} aria-labelledby={`${ageGroupId}-legend`}>
          <legend id={`${ageGroupId}-legend`} className={styles.legend}>
            <span className={styles.legendEyebrow}>alter (optional)</span>
            <span className={styles.legendHeading}>wenn’s passt.</span>
          </legend>
          <div className={styles.chipRow}>
            <label className={styles.chip}>
              <input
                type="radio"
                name="age_range"
                value="none"
                defaultChecked={zuletzt.alter === 'none'}
                className={styles.chipInput}
              />
              <span>keine angabe</span>
            </label>
            {AGE_OPTIONS.map((a) => (
              <label key={a.key} className={styles.chip}>
                <input
                  type="radio"
                  name="age_range"
                  value={a.key}
                  defaultChecked={zuletzt.alter === a.key}
                  className={styles.chipInput}
                />
                <span>{a.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <HilfeBeimSchreiben />

        <fieldset className={styles.fieldset} aria-labelledby={`${promptGroupId}-okay`}>
          <legend id={`${promptGroupId}-okay`} className={styles.legend}>
            <span className={styles.legendEyebrow}>dein ja</span>
            <span className={styles.legendHeading}>zwei häkchen, dann kannst du ihn abschicken.</span>
          </legend>
          <Zustimmung art="bericht" fehler={zustimmungFehler} zuletzt={zuletzt.angaben} />
        </fieldset>

        <div className={styles.actions}>
          <a href="/mit-glied/eingang" className={styles.ghost}>
            abbrechen
          </a>
          <SubmitPill />
        </div>
      </form>
    </Chapter>
  );
}

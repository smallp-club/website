'use client';

import { useActionState, useEffect, useId, useRef, useState, useTransition } from 'react';
import {
  ChatCircleThin,
  HandHeartThin,
  HandshakeThin,
  HeartFill,
  HeartThin,
  HourglassSimpleThin,
  LightbulbThin,
} from '@/components/icons/ResonanceIcons';
import { Klebezettel } from '@/components/v2/Bericht/Klebezettel';
import {
  COMMENT_MAX,
  REACTION_KINDS,
  REACTION_LABEL,
  type ResonanceComment,
  type StoryResonance as StoryResonanceData,
} from '@/lib/members/resonance-shared';
import { REAGIEREN_ZU, SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import type { ReactionKind } from '@/lib/supabase/types';
import { submitCommentAction, toggleReactionAction } from '../resonance-actions';
import { initialCommentFormState, type CommentFormState } from '../resonance-types';
import { SuicideHelpStrip } from '@/app/[locale]/_components/SuicideHelpStrip';
import styles from './StoryResonance.module.css';
import { Clubname } from '@/components/v2/Clubname';

const REACTION_ICON: Record<ReactionKind, typeof HandshakeThin> = {
  kenn_ich: HandshakeThin,
  danke: HandHeartThin,
  regt_an: LightbulbThin,
};

const KEINE: Record<ReactionKind, number> = { kenn_ich: 0, danke: 0, regt_an: 0 };

const DATE_SHORT = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Berlin',
});

const UNLOCK_FORMAT = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});

interface StoryResonanceProps {
  storyId: string;
  initial: StoryResonanceData;
  /** ISO-Zeitpunkt, ab dem das Mitglied mitmachen darf. null = jetzt schon. */
  lockedUntil: string | null;
  /** Auf der Seite des eigenen Berichts: nur die Kommentare, gleich offen. */
  eigener?: boolean;
}

type Panel = 'none' | 'reactions' | 'comments';

/**
 * Resonanz-Leiste unter einem Bericht (nur für Mitglieder gerendert).
 *
 * Ruhezustand: Herz mit Gesamtzahl der Reaktionen + Kommentar-Knopf.
 * Herz öffnet die drei Reaktionen, Sprechblase öffnet die Kommentare.
 * Kommentare erscheinen erst nach Freigabe; den eigenen wartenden sieht
 * nur der Autor, markiert als „wartet auf freigabe".
 *
 * Die eigene Reaktion klebt als Zettel unten am Blatt, genau so findet sie auch
 * die Person, die den Bericht geschrieben hat.
 */
export function StoryResonance({
  storyId,
  initial,
  lockedUntil,
  eigener = false,
}: StoryResonanceProps) {
  const [panel, setPanel] = useState<Panel>(eigener ? 'comments' : 'none');
  const [counts, setCounts] = useState(initial.counts);
  const [total, setTotal] = useState(initial.total);
  const [mine, setMine] = useState<ReactionKind | null>(initial.mine);
  const [frisch, setFrisch] = useState(false);
  const [comments, setComments] = useState<ResonanceComment[]>(initial.comments);
  const [reactionError, setReactionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const panelId = useId();
  const locked = lockedUntil !== null;
  const approvedCount = comments.filter((c) => !c.pending).length;
  // Ein wartender Kommentar pro Bericht: solange er wartet, kein Formular.
  // Der Server erzwingt dasselbe (Action + Unique-Index, Migration 0012).
  const hasPending = comments.some((c) => c.pending);
  const [justPosted, setJustPosted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  function toggle(next: Panel) {
    setPanel((current) => (current === next ? 'none' : next));
  }

  function react(kind: ReactionKind) {
    if (locked || isPending || (!SCHREIBEN_OFFEN && mine !== kind)) return;
    setReactionError(null);

    // Optimistisch umschalten, Server-Antwort ist danach die Wahrheit.
    const prev = { counts, total, mine };
    const nextCounts = { ...counts };
    if (mine) nextCounts[mine] -= 1;
    const removing = mine === kind;
    if (!removing) nextCounts[kind] += 1;
    setCounts(nextCounts);
    setTotal(prev.total + (removing ? -1 : mine ? 0 : 1));
    setMine(removing ? null : kind);
    setFrisch(true);

    startTransition(async () => {
      const res = await toggleReactionAction(storyId, kind);
      if (res.ok) {
        setCounts(res.counts);
        setTotal(res.total);
        setMine(res.mine);
      } else {
        setCounts(prev.counts);
        setTotal(prev.total);
        setMine(prev.mine);
        setReactionError(res.message);
      }
    });
  }

  const HeartIcon = mine ? HeartFill : HeartThin;
  const lockNote = lockedUntil
    ? `mitmachen kannst du ab ${UNLOCK_FORMAT.format(new Date(lockedUntil)).toLowerCase()} uhr. 24 stunden nach deiner anmeldung, damit hier keiner spammt.`
    : null;

  return (
    <div className={styles.root}>
      {!eigener && (
        <div className={styles.bar}>
          <button
            type="button"
            className={styles.barButton}
            data-active={mine ? 'true' : undefined}
            aria-expanded={panel === 'reactions'}
            aria-controls={`${panelId}-reactions`}
            onClick={() => toggle('reactions')}
          >
            <HeartIcon className={styles.barIcon} />
            <span className={styles.count}>{total}</span>
            <span className={styles.srOnly}>
              {total === 1 ? 'reaktion' : 'reaktionen'}, reaktionen zeigen
            </span>
          </button>
          <button
            type="button"
            className={styles.barButton}
            aria-expanded={panel === 'comments'}
            aria-controls={`${panelId}-comments`}
            onClick={() => toggle('comments')}
          >
            <ChatCircleThin className={styles.barIcon} />
            <span className={styles.count}>{approvedCount}</span>
            <span className={styles.srOnly}>
              {approvedCount === 1 ? 'kommentar' : 'kommentare'}, kommentare zeigen
            </span>
          </button>
        </div>
      )}

      {panel === 'reactions' && (
        <div id={`${panelId}-reactions`} className={styles.panel}>
          <ul className={styles.reactions} role="list" aria-label="reaktionen">
            {REACTION_KINDS.map((kind) => {
              const Icon = REACTION_ICON[kind];
              return (
                <li key={kind}>
                  <button
                    type="button"
                    className={styles.reaction}
                    aria-pressed={mine === kind}
                    disabled={locked || (!SCHREIBEN_OFFEN && mine !== kind)}
                    onClick={() => react(kind)}
                  >
                    <Icon className={styles.reactionIcon} />
                    <span className={styles.reactionLabel}>{REACTION_LABEL[kind]}</span>
                    <span className={styles.reactionCount}>{counts[kind]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className={styles.note}>
            {!SCHREIBEN_OFFEN
              ? `${REAGIEREN_ZU}${mine ? ' deine reaktion von früher kannst du zurücknehmen, tipp sie nochmal an.' : ''}`
              : (lockNote ??
                'tippst du was an, klebt ein zettel am bericht. wer den bericht geschrieben hat, sieht den zettel, aber nicht deinen namen.')}
          </p>
          {reactionError && (
            <p className={styles.error} role="alert">
              {reactionError}
            </p>
          )}
        </div>
      )}

      {panel === 'comments' && (
        <div id={`${panelId}-comments`} className={styles.panel}>
          {comments.length === 0 ? (
            <p className={styles.note}>noch kein kommentar.</p>
          ) : (
            <ul className={styles.comments} role="list" aria-label="kommentare">
              {comments.map((c) => (
                <li key={c.id} className={styles.comment} data-pending={c.pending || undefined}>
                  <p className={styles.commentBody}>{c.body}</p>
                  <p className={styles.commentMeta}>
                    <span className={styles.commentAuthor}>
                      <Clubname name={c.pseudonym} />
                    </span>
                    {c.pending ? (
                      <span> · wartet auf freigabe, nur du siehst ihn</span>
                    ) : (
                      <span> · {DATE_SHORT.format(new Date(c.createdAt)).toLowerCase()}</span>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {hasPending ? (
            <>
              <WaitingNotice focusOnMount={justPosted} />
              {showHelp && <SuicideHelpStrip />}
            </>
          ) : !SCHREIBEN_OFFEN ? (
            <p className={styles.note}>
              kommentieren geht gerade nicht. wir wollen dich vorher ausdrücklich fragen, ob wir
              deinen text zeigen dürfen, und diese frage fehlt noch.
            </p>
          ) : lockNote ? (
            <p className={styles.note}>{lockNote}</p>
          ) : (
            <CommentForm
              storyId={storyId}
              onPosted={(c, help) => {
                setJustPosted(true);
                setShowHelp(help);
                setComments((list) => [...list, c]);
              }}
            />
          )}
        </div>
      )}

      {mine && !eigener && (
        <Klebezettel key={mine} zahl={{ ...KEINE, [mine]: 1 }} seed={storyId} frisch={frisch} />
      )}
    </div>
  );
}

/**
 * Ersetzt das Formular, solange der eigene Kommentar auf Freigabe wartet.
 * Direkt nach dem Abschicken bekommt der Kasten den Fokus, damit
 * Screenreader ihn vorlesen und er nicht unter dem Formular untergeht.
 */
function WaitingNotice({ focusOnMount }: { focusOnMount: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);

  return (
    <div ref={ref} className={styles.waiting} role="status" tabIndex={-1}>
      <HourglassSimpleThin className={styles.waitingIcon} />
      <p className={styles.waitingText}>
        <strong className={styles.waitingTitle}>
          {SCHREIBEN_OFFEN
            ? 'danke. wir lesen ihn, dann steht er hier.'
            : 'danke. dein kommentar wartet noch.'}
        </strong>
        {SCHREIBEN_OFFEN && <span>bis dahin geht unter diesem bericht kein zweiter.</span>}
      </p>
    </div>
  );
}

function CommentForm({
  storyId,
  onPosted,
}: {
  storyId: string;
  onPosted: (comment: ResonanceComment, showHelp: boolean) => void;
}) {
  const [state, formAction, pending] = useActionState<CommentFormState, FormData>(
    submitCommentAction,
    initialCommentFormState,
  );
  const [length, setLength] = useState(0);
  /** React leert das Formular nach dem Absenden, bei einem Fehler soll der Text noch dastehen. */
  const [zuletzt, setZuletzt] = useState('');
  const handled = useRef<CommentFormState | null>(null);
  const fieldId = useId();

  useEffect(() => {
    if (state.status === 'success' && handled.current !== state) {
      handled.current = state;
      onPosted(state.comment, state.showSuicideStrip);
      setZuletzt('');
      setLength(0);
    }
  }, [state, onPosted]);

  return (
    <form
      action={formAction}
      className={styles.form}
      onSubmit={(e) => setZuletzt(String(new FormData(e.currentTarget).get('body') ?? ''))}
    >
      <input type="hidden" name="story_id" value={storyId} />
      <label htmlFor={fieldId} className={styles.label}>
        dein kommentar
      </label>
      <textarea
        id={fieldId}
        name="body"
        rows={3}
        maxLength={COMMENT_MAX}
        required
        className={styles.textarea}
        defaultValue={zuletzt}
        onChange={(e) => setLength(e.target.value.length)}
        aria-describedby={`${fieldId}-hint`}
      />
      <p id={`${fieldId}-hint`} className={styles.hint}>
        {length}/{COMMENT_MAX} zeichen. wir lesen jeden kommentar, bevor er hier steht.
      </p>
      {state.status === 'error' && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? 'einen moment' : 'abschicken'}
      </button>
    </form>
  );
}

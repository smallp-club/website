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
import { angabenAus, type Angaben, type ZustimmungsFehler } from '@/lib/members/zustimmung';
import { Zustimmung } from '@/components/v2/Zustimmung';
import {
  deleteCommentAction,
  submitCommentAction,
  toggleReactionAction,
} from '../resonance-actions';
import {
  initialCommentFormState,
  type CommentFormState,
  type ReactionResult,
} from '../resonance-types';
import { ReportForm } from './ReportForm';
import { SuicideHelpStrip } from '@/app/[locale]/_components/SuicideHelpStrip';
import styles from './StoryResonance.module.css';
import { Clubname } from '@/components/v2/Clubname';
import { MACHER } from '@/content/macher';
import { Mail } from '@/components/v2/Mail';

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
  /** Hat das Mitglied dem Speichern von Kommentaren und Reaktionen schon zugestimmt? */
  zugestimmt: boolean;
  /** Auf der Seite des eigenen Berichts: nur die Kommentare, gleich offen. */
  eigener?: boolean;
}

/** Ohne das würde ein Funkloch die ganze Seite gegen die Fehlerseite tauschen. */
const ohneNetz = () => ({
  ok: false as const,
  message: 'das kam nicht bei uns an. schau, ob du netz hast, und tipp nochmal.',
  zustimmung: undefined,
  frage: undefined,
});

type Panel = 'none' | 'reactions' | 'comments';

/**
 * Resonanz-Leiste unter einem Bericht (nur für Mitglieder gerendert).
 *
 * Ruhezustand: Herz mit Gesamtzahl der Reaktionen + Kommentar-Knopf.
 * Herz öffnet die drei Reaktionen, Sprechblase öffnet die Kommentare.
 * Kommentare erscheinen erst nach Freigabe. Den eigenen wartenden sieht nur, wer ihn geschrieben
 * hat, ebenso einen abgelehnten oder heruntergenommenen, mit dem Grund.
 *
 * Vor der ersten Reaktion oder dem ersten Kommentar fragt das Panel einmal nach der Zustimmung.
 * Ob gefragt werden muss, entscheidet der Server, `zugestimmt` spart nur den Umweg.
 *
 * Die eigene Reaktion klebt als Zettel unten am Blatt, genau so findet sie auch
 * die Person, die den Bericht geschrieben hat.
 */
export function StoryResonance({
  storyId,
  initial,
  lockedUntil,
  zugestimmt,
  eigener = false,
}: StoryResonanceProps) {
  const [panel, setPanel] = useState<Panel>(eigener ? 'comments' : 'none');
  const [counts, setCounts] = useState(initial.counts);
  const [total, setTotal] = useState(initial.total);
  const [mine, setMine] = useState<ReactionKind | null>(initial.mine);
  const [frisch, setFrisch] = useState(false);
  const [comments, setComments] = useState<ResonanceComment[]>(initial.comments);
  const [reactionError, setReactionError] = useState<string | null>(null);
  /** Angetippt, aber noch ohne Zustimmung. Nach dem Ja zählt genau dieser Tipp. */
  const [frage, setFrage] = useState<ReactionKind | null>(null);
  const [frageFehler, setFrageFehler] = useState<ZustimmungsFehler | null>(null);
  const [isPending, startTransition] = useTransition();

  const panelId = useId();
  const locked = lockedUntil !== null;
  const approvedCount = comments.filter((c) => !c.pending && !c.weg).length;
  // Ein wartender Kommentar pro Bericht: solange er wartet, kein Formular.
  // Der Server erzwingt dasselbe (Action + Unique-Index, Migration 0012).
  const hasPending = comments.some((c) => c.pending);
  const [justPosted, setJustPosted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [geloescht, setGeloescht] = useState(false);

  function toggle(next: Panel) {
    setPanel((current) => (current === next ? 'none' : next));
  }

  const knopfId = (kind: ReactionKind) => `${panelId}-${kind}`;

  function react(kind: ReactionKind, angaben?: Angaben) {
    if (locked || isPending || (!SCHREIBEN_OFFEN && mine !== kind)) return;
    setReactionError(null);
    if (!zugestimmt && !angaben && mine !== kind) {
      setFrageFehler(null);
      setFrage(kind);
      return;
    }

    if (angaben) {
      startTransition(async () => {
        const res = await toggleReactionAction(storyId, kind, angaben).catch(ohneNetz);
        if (res.ok) {
          uebernimm(res);
          setFrisch(true);
          schliesseFrage(kind);
        } else if (res.zustimmung) {
          setFrageFehler(res.zustimmung);
        } else {
          setFrageFehler(null);
          setReactionError(res.message ?? null);
        }
      });
      return;
    }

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
      const res = await toggleReactionAction(storyId, kind).catch(ohneNetz);
      if (res.ok) {
        uebernimm(res);
      } else {
        setCounts(prev.counts);
        setTotal(prev.total);
        setMine(prev.mine);
        setReactionError(res.message ?? null);
        // Die Zustimmung ist inzwischen zurückgenommen, zum Beispiel in einem zweiten Tab.
        if (res.frage) setFrage(kind);
      }
    });
  }

  function uebernimm(res: Extract<ReactionResult, { ok: true }>) {
    setCounts(res.counts);
    setTotal(res.total);
    setMine(res.mine);
  }

  /** Die Frage verschwindet, der Fokus geht zurück an den Knopf, mit dem sie aufging. */
  function schliesseFrage(kind: ReactionKind) {
    setFrage(null);
    setFrageFehler(null);
    document.getElementById(knopfId(kind))?.focus();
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
                    id={knopfId(kind)}
                    type="button"
                    className={styles.reaction}
                    data-frage={frage === kind || undefined}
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
          {frage && (
            <ReaktionsFrage
              kind={frage}
              fehler={frageFehler}
              laeuft={isPending}
              onJa={(angaben) => react(frage, angaben)}
              onNein={() => schliesseFrage(frage)}
            />
          )}
          <p className={styles.note}>
            {!SCHREIBEN_OFFEN
              ? `${REAGIEREN_ZU}${mine ? ' deine reaktion von früher kannst du zurücknehmen, tipp sie nochmal an.' : ''}`
              : (lockNote ??
                'tippst du was an, klebt ein zettel am bericht. wer den bericht geschrieben hat, sieht den zettel, aber nicht deinen namen. nochmal antippen nimmt ihn weg.')}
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
                    {c.weg ? (
                      <span>
                        {' '}
                        · {c.weg.herunter ? 'heruntergenommen' : 'nicht freigegeben'}, andere mit-glieder sehen ihn nicht
                      </span>
                    ) : c.ohneZustimmung ? (
                      <span> · erscheint nicht, andere mit-glieder sehen ihn nicht</span>
                    ) : c.pending ? (
                      <span> · wartet auf freigabe, andere mit-glieder sehen ihn nicht</span>
                    ) : (
                      <span> · {DATE_SHORT.format(new Date(c.createdAt)).toLowerCase()}</span>
                    )}
                  </p>
                  {c.weg && (
                    <p className={styles.commentGrund}>
                      {c.weg.grund && <>grund: {c.weg.grund} </>}
                      <span>
                        {c.weg.grund ? (
                          'siehst du das anders? was du tun kannst,'
                        ) : (
                          <>
                            willst du den grund wissen? schreib an{' '}
                            <a href="mailto:hello@smallp.club">
                              <Mail an="hello" />
                            </a>
                            . was du noch tun kannst,
                          </>
                        )}{' '}
                        steht in den{' '}
                        <a href="/hausregeln#widerspruch" target="_blank" rel="noopener">
                          hausregeln
                        </a>
                        .
                      </span>
                    </p>
                  )}
                  {c.mine ? (
                    <KommentarLoeschen
                      id={c.id}
                      onWeg={() => {
                        setComments((list) => list.filter((x) => x.id !== c.id));
                        setJustPosted(false);
                        setShowHelp(false);
                        setGeloescht(true);
                      }}
                    />
                  ) : (
                    <ReportForm was="kommentar" id={c.id} />
                  )}
                </li>
              ))}
            </ul>
          )}

          {geloescht && <Geloescht />}

          {comments.some((c) => c.ohneZustimmung) ? (
            <p className={styles.note}>
              als du den kommentar geschrieben hast, haben wir dich nicht gefragt, ob wir ihn zeigen
              dürfen. deshalb erscheint er nicht. lösch ihn, dann kannst du hier einen neuen
              schreiben.
            </p>
          ) : hasPending ? (
            <>
              <WaitingNotice focusOnMount={justPosted} />
              {showHelp && <SuicideHelpStrip />}
            </>
          ) : !SCHREIBEN_OFFEN ? (
            <p className={styles.note}>kommentieren geht gerade nicht.</p>
          ) : lockNote ? (
            <p className={styles.note}>{lockNote}</p>
          ) : (
            <CommentForm
              storyId={storyId}
              zugestimmt={zugestimmt}
              onPosted={(c, help) => {
                setGeloescht(false);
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
            ? `danke. ${MACHER} vom club liest ihn, das kann ein paar tage dauern.`
            : 'danke. dein kommentar wartet noch.'}
        </strong>
        {SCHREIBEN_OFFEN && (
          <span>
            kommt er durch, sehen ihn alle mit-glieder. wenn nicht, steht hier, warum. bis dahin geht
            unter diesem bericht kein zweiter.
          </span>
        )}
      </p>
    </div>
  );
}

/** Die Frage vor der ersten Reaktion, direkt unter dem Knopf, der sie ausgelöst hat. */
function ReaktionsFrage({
  kind,
  fehler,
  laeuft,
  onJa,
  onNein,
}: {
  kind: ReactionKind;
  fehler: ZustimmungsFehler | null;
  laeuft: boolean;
  onJa: (angaben: Angaben) => void;
  onNein: () => void;
}) {
  const titel = useRef<HTMLParagraphElement>(null);
  const titelId = useId();
  useEffect(() => titel.current?.focus(), []);

  return (
    <form
      className={styles.form}
      aria-labelledby={titelId}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onJa(angabenAus(new FormData(e.currentTarget)));
      }}
    >
      <p ref={titel} id={titelId} tabIndex={-1} className={styles.frage}>
        eine frage, bevor dein „{REACTION_LABEL[kind]}“ dranklebt.
      </p>
      <Zustimmung art="resonanz" fehler={fehler} />
      <div className={styles.knoepfe}>
        <button type="button" className={styles.leise} onClick={onNein} disabled={laeuft}>
          doch nicht
        </button>
        <button type="submit" className={styles.submit} disabled={laeuft}>
          {laeuft ? 'einen moment' : 'zustimmen und drankleben'}
        </button>
      </div>
    </form>
  );
}

/** Der Knopf ist mit dem Kommentar weg, also bekommt die Bestätigung den Fokus. */
function Geloescht() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} tabIndex={-1} className={styles.note} role="status">
      dein kommentar ist gelöscht.
    </p>
  );
}

/** „löschen“ am eigenen Kommentar. Beim ersten Tipp fragt es nach, beim zweiten ist er weg. */
function KommentarLoeschen({ id, onWeg }: { id: string; onWeg: () => void }) {
  const [offen, setOffen] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, startTransition] = useTransition();
  const ja = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const warOffen = useRef(false);

  useEffect(() => {
    if (offen) ja.current?.focus();
    else if (warOffen.current) start.current?.focus();
    warOffen.current = offen;
  }, [offen]);

  if (!offen) {
    return (
      <button
        ref={start}
        type="button"
        className={styles.textKnopf}
        onClick={() => setOffen(true)}
      >
        löschen
      </button>
    );
  }
  return (
    <div className={styles.nachfrage} role="group" aria-label="kommentar löschen">
      <button
        type="button"
        className={styles.textKnopf}
        disabled={laeuft}
        onClick={() => setOffen(false)}
      >
        behalten
      </button>
      <button
        ref={ja}
        type="button"
        className={styles.textKnopf}
        disabled={laeuft}
        onClick={() =>
          startTransition(async () => {
            const res = await deleteCommentAction(id).catch(ohneNetz);
            if (res.ok) onWeg();
            else setFehler(res.message);
          })
        }
      >
        {laeuft ? 'einen moment' : 'ja, endgültig löschen'}
      </button>
      {fehler && (
        <p className={styles.error} role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

function CommentForm({
  storyId,
  zugestimmt,
  onPosted,
}: {
  storyId: string;
  zugestimmt: boolean;
  onPosted: (comment: ResonanceComment, showHelp: boolean) => void;
}) {
  const [state, formAction, pending] = useActionState<CommentFormState, FormData>(
    submitCommentAction,
    initialCommentFormState,
  );
  const [length, setLength] = useState(0);
  /** React leert das Formular nach dem Absenden, bei einem Fehler soll der Text noch dastehen. */
  const [zuletzt, setZuletzt] = useState<{ body: string; angaben?: Angaben }>({ body: '' });
  const handled = useRef<CommentFormState | null>(null);
  const fieldId = useId();

  useEffect(() => {
    if (state.status === 'success' && handled.current !== state) {
      handled.current = state;
      onPosted(state.comment, state.showSuicideStrip);
      setZuletzt({ body: '' });
      setLength(0);
    }
  }, [state, onPosted]);

  return (
    <form
      action={formAction}
      className={styles.form}
      noValidate
      onSubmit={(e) => {
        const daten = new FormData(e.currentTarget);
        setZuletzt({ body: String(daten.get('body') ?? ''), angaben: angabenAus(daten) });
      }}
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
        defaultValue={zuletzt.body}
        onChange={(e) => setLength(e.target.value.length)}
        aria-invalid={state.status === 'error' && state.message ? true : undefined}
        aria-describedby={
          state.status === 'error' && state.message
            ? `${fieldId}-fehler ${fieldId}-hint`
            : `${fieldId}-hint`
        }
      />
      <p id={`${fieldId}-hint`} className={styles.hint}>
        {length}/{COMMENT_MAX} zeichen. {MACHER} vom club liest jeden kommentar selbst, bevor er hier steht.
        was hier nicht erscheint, steht in den{' '}
        {/* Eigener Tab, sonst ist weg, was gerade im Formular steht. */}
        <a href="/hausregeln" target="_blank" rel="noopener">
          hausregeln
        </a>
        .
      </p>
      {state.status === 'error' && state.message && (
        <p id={`${fieldId}-fehler`} className={styles.error} role="alert">
          {state.message}
        </p>
      )}
      {/* Erst wenn jemand wirklich schreibt. Wer nur liest, soll keine Einwilligung vor sich haben. */}
      {!zugestimmt && (length > 0 || state.status === 'error') && (
        <Zustimmung
          art="resonanz"
          fehler={state.status === 'error' ? state.zustimmung : undefined}
          zuletzt={zuletzt.angaben}
        />
      )}
      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? 'einen moment' : 'abschicken'}
      </button>
    </form>
  );
}

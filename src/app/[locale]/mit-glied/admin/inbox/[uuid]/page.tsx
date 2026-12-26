/**
 * /mit-glied/admin/inbox/[uuid] — Detail (V2, Plakat-Sprache).
 *
 * Wartend: durchlassen, ablehnen, sperren (mit TOTP-Re-Auth). Erschienen: bei einer Meldung
 * stehen lassen oder herunternehmen, sonst nur herunternehmen. Heruntergenommen: wieder zeigen.
 * Dasselbe gilt für die Kommentare darunter. Farbsprache MEMBER_SECURITY §7: durchlassen =
 * Turquoise, nicht durch = Sienna, sperren = Schwarz.
 */

import { notFound } from 'next/navigation';
import Link from 'next/link';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { KRISE, loadGemeldet } from '@/lib/members/aufgaben';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { AdminAuditLogRow, StoryCommentRow, StoryRow } from '@/lib/supabase/types';
import { istHeruntergenommen, PROMPT_OPTIONS } from '../../../erfahrungen/neu/story-types';
import { approveStoryAction, rejectStoryAction } from '../actions';
import { banUserFromStoryAction } from '../../blocklist/actions';
import { Chapter, EndLink, Margin, PageHead, SubHead, Wide, pageStyles } from '@/components/v2/Page';
import { ShellWrap } from '../../../_components/MemberShell';
import { MemberPage } from '../../../_components/MemberPage';
import { adminStand, FEHLER, FREIGEBEN_ZU, grundVon } from '../../_components/protokoll';
import { Aufklappen } from './Aufklappen';
import { Gelesen, Herunternehmen, WiederZeigen } from './Herunternehmen';
import ui from '../../_components/adminUi.module.css';
import styles from './detail.module.css';
import { Clubname } from '@/components/v2/Clubname';

export const metadata = {
  title: 'admin · inbox · detail.',
  robots: { index: false, follow: false },
};

const PROMPT_LABEL: Record<string, string> = Object.fromEntries(
  PROMPT_OPTIONS.map((p) => [p.key, p.label])
);

const DATE_TIME_LONG = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});

const DATE_TIME = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});

type KommentarZeile = Pick<
  StoryCommentRow,
  'id' | 'pseudonym' | 'body' | 'status' | 'created_at' | 'approved_at'
>;
type ProtokollZeile = Pick<
  AdminAuditLogRow,
  'action' | 'target_id' | 'metadata' | 'created_at'
>;

interface PageProps {
  params: Promise<{ uuid: string }>;
  searchParams: Promise<{ reauth?: string; fehler?: string }>;
}

export default async function AdminInboxDetailPage({ params, searchParams }: PageProps) {
  const { uuid } = await params;
  const session = await requireAdminWithMfa(`/mit-glied/admin/inbox/${uuid}`);
  const { reauth, fehler } = await searchParams;
  const reauthFailed = reauth === 'failed';

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { data, error } = await storiesTable
    .select('id, pseudonym, prompt_key, body, status, flags, age_range, created_at, approved_at')
    .eq('id', uuid)
    .maybeSingle();

  if (error) console.error('[admin-detail]', error);
  if (!data) notFound();

  const story = data as StoryRow;
  const isPending = story.status === 'pending';
  const erschienen = story.status === 'approved';
  const herunter = istHeruntergenommen(story);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;
  const [gemeldet, { data: commentData, error: commentError }] = await Promise.all([
    loadGemeldet(story.id),
    commentsTable
      .select('id, pseudonym, body, status, created_at, approved_at')
      .eq('story_id', story.id)
      .not('approved_at', 'is', null)
      .order('created_at', { ascending: true })
      .limit(200),
  ]);
  if (commentError) console.error('[admin-detail-comments]', commentError);
  const kommentare = (commentData ?? []) as KommentarZeile[];
  const meldungen = gemeldet?.[0]?.meldungen ?? [];
  const mitGrund = meldungen.filter((m) => m.reason);
  const ohneGrund = meldungen.length - mitGrund.length;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  const { data: auditData, error: auditError } = await auditTable
    .select('action, target_id, metadata, created_at')
    .in('target_id', [story.id, ...kommentare.map((k) => k.id)])
    .order('created_at', { ascending: false })
    .limit(200);
  if (auditError) console.error('[admin-detail-audit]', auditError);
  const schritte = ((auditData ?? []) as ProtokollZeile[]).filter((z) => z.metadata?.schritt);
  const gelesen = schritte.some((s) => s.target_id === story.id && s.metadata!.schritt === 'gelesen');
  /** Der letzte Schritt nach dem Erscheinen, in einem Satz mit Zeit und Grund. */
  const zuletzt = (id: string) => {
    const z = schritte.find((s) => s.target_id === id && s.metadata!.schritt !== 'gelesen');
    if (!z) return null;
    const wann = DATE_TIME_LONG.format(new Date(z.created_at)).toLowerCase();
    if (z.metadata!.schritt === 'herunter') return `seit ${wann} nicht mehr zu lesen. grund: ${grundVon(z)}`;
    if (z.metadata!.schritt === 'wieder') return `am ${wann} wieder gezeigt.`;
    return `am ${wann} nach einer meldung geprüft und stehen gelassen.`;
  };

  // Solange „durchlassen“ gesperrt ist, steht „nicht durch“ hinter dem Aufklapper. Sonst wäre es der
  // einzige Knopf, und wer die Aufgabe loswerden will, lehnt ab.
  const ablehnen = (
    <form action={rejectStoryAction}>
      <input type="hidden" name="story_id" value={story.id} />
      <SubmitButton variant="destructive" loadingLabel="einen moment">
        nicht durch
      </SubmitButton>
    </form>
  );

  return (
    <ShellWrap session={session} pageLabel="bericht prüfen">
      <MemberPage>
      <PageHead
        eyebrow="bericht prüfen"
        title={<Clubname name={story.pseudonym} />}
        lead={`${DATE_TIME_LONG.format(new Date(story.created_at)).toLowerCase()}${story.age_range ? ` · alter: ${story.age_range.replace('_', ' bis ')}` : ''}`}
        size="klein"
      >
        <ul className={ui.flags} role="list" aria-label="status und flags">
          <li>
            <span className={[ui.flag, styles.statusTag].join(' ')} data-status={story.status}>
              {adminStand(story)}
            </span>
          </li>
          {story.flags.map((f) => (
            <li key={f}>
              <span className={ui.flag} data-level={f.startsWith('flag_high:') ? 'high' : 'low'}>
                {f.replace(/^flag_(high|low):/, '')}
              </span>
            </li>
          ))}
        </ul>
        {fehler && FEHLER[fehler] && (
          <p className={ui.notice} role="alert">
            {FEHLER[fehler]}
          </p>
        )}
        {!gemeldet && (
          <p className={ui.notice} role="alert">
            die meldungen zum bericht laden gerade nicht. schau gleich nochmal rein.
          </p>
        )}
        {commentError && (
          <p className={ui.notice} role="alert">
            die kommentare darunter laden gerade nicht.
          </p>
        )}
        {auditError && (
          <p className={ui.notice} role="alert">
            das protokoll lädt gerade nicht. zeit und grund der letzten entscheidung fehlen deshalb.
          </p>
        )}
      </PageHead>

      <Chapter
        eyebrow="prompt"
        title={<em className={styles.promptTitle}>{PROMPT_LABEL[story.prompt_key] ?? story.prompt_key}</em>}
        aside={
          meldungen.length > 0 && (
            <Margin
              label={meldungen.length === 1 ? 'gemeldet' : `${meldungen.length}-mal gemeldet`}
            >
              {mitGrund.map((m) => (
                <span key={m.id} className={styles.meldung}>
                  „{m.reason}“
                  <span className={styles.meldungZeit}>
                    {DATE_TIME.format(new Date(m.reported_at))}
                  </span>
                </span>
              ))}
              {ohneGrund > 0 && (
                <span className={styles.meldung}>
                  {mitGrund.length === 0
                    ? 'ohne grund.'
                    : ohneGrund === 1
                      ? 'und einmal ohne grund.'
                      : `und ${ohneGrund}-mal ohne grund.`}
                </span>
              )}
            </Margin>
          )
        }
      >
        <SubHead>text</SubHead>
        <blockquote className={styles.bodyQuote}>{story.body}</blockquote>
        <p className={ui.hint}>{story.body.length} zeichen.</p>
        {isPending && story.flags.includes(KRISE) && !gelesen && !auditError && (
          <Gelesen art="story" id={story.id} storyId={story.id} />
        )}
      </Chapter>

      {isPending && (
        <Chapter
          eyebrow="entscheiden"
          title={SCHREIBEN_OFFEN ? 'durchlassen oder nicht.' : 'der text wartet noch.'}
          sunken
        >
          <p>
            {SCHREIBEN_OFFEN ? (
              <>
                lässt du ihn durch, steht er mit clubname unter{' '}
                <Link href="/stimmen" className={pageStyles.link}>
                  stimmen
                </Link>
                . wenn nicht, sehen andere ihn nicht.
              </>
            ) : (
              FREIGEBEN_ZU.bericht
            )}
          </p>
          <div className={styles.actionRow}>
            {SCHREIBEN_OFFEN && ablehnen}
            <form action={approveStoryAction}>
              <input type="hidden" name="story_id" value={story.id} />
              <SubmitButton
                variant="accent"
                loadingLabel="einen moment"
                disabled={!SCHREIBEN_OFFEN}
              >
                durchlassen
              </SubmitButton>
            </form>
          </div>
          {!SCHREIBEN_OFFEN && (
            <Aufklappen titel="nicht durch (endgültig)">
              <p className={ui.hint}>
                lässt sich nicht zurücknehmen. wer den text geschrieben hat, liest dann, dass er
                nicht freigegeben ist.
              </p>
              {ablehnen}
            </Aufklappen>
          )}
          <Aufklappen titel="user sperren (endgültig)">
              <p className={ui.hint}>
                löscht den account komplett, setzt email-hash auf blocklist.
                unwiderruflich. nur bei brigading, hass, oder wiederholten verstößen.
              </p>
              {reauthFailed && (
                <p className={ui.notice} role="alert">
                  der 2fa-code war nicht aktuell. sperren wurde nicht ausgeführt.
                  nimm den code, der gerade in deiner app steht, und probier nochmal.
                </p>
              )}
              <form action={banUserFromStoryAction} className={styles.banForm}>
                <input type="hidden" name="story_id" value={story.id} />
                <label className={ui.label} htmlFor="ban-reason">
                  grund (interner vermerk)
                </label>
                <textarea
                  id="ban-reason"
                  name="reason"
                  rows={2}
                  maxLength={500}
                  className={ui.textarea}
                  placeholder="z.b. brigading welle 2026-06-24"
                />
                <label className={ui.label} htmlFor="ban-totp">
                  bestätigung mit 2fa-code
                </label>
                <input
                  id="ban-totp"
                  type="text"
                  name="totp_code"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  spellCheck={false}
                  placeholder="123456"
                  className={ui.codeInput}
                />
                <p className={ui.hint}>
                  sperren ist nicht zurückzunehmen. die sechs ziffern aus deiner
                  authenticator-app sind die bewusste bestätigung.
                </p>
                <div>
                  <SubmitButton variant="primary" loadingLabel="einen moment">
                    account löschen + sperren
                  </SubmitButton>
                </div>
              </form>
          </Aufklappen>
        </Chapter>
      )}

      {erschienen && meldungen.length > 0 && (
        <Chapter eyebrow="entscheiden" title="bleibt der bericht stehen?" sunken>
          <p>
            nimmst du ihn herunter, ist er sofort von der website weg. du kannst ihn später wieder
            zeigen. lässt du ihn stehen, ist das hier erledigt.
          </p>
          <Herunternehmen
            art="story"
            id={story.id}
            storyId={story.id}
            meldungen={meldungen.map((m) => m.id)}
          />
        </Chapter>
      )}

      {erschienen && meldungen.length === 0 && (
        <Chapter eyebrow="entschieden" sunken>
          <p>
            veröffentlicht
            {story.approved_at && ` am ${DATE_TIME_LONG.format(new Date(story.approved_at)).toLowerCase()}`}.{' '}
            {zuletzt(story.id)}
          </p>
          <Aufklappen titel="herunternehmen">
            <p className={ui.hint}>
              er ist dann sofort von der website weg. du kannst ihn wieder zeigen.
            </p>
            <Herunternehmen art="story" id={story.id} storyId={story.id} />
          </Aufklappen>
        </Chapter>
      )}

      {herunter && (
        <Chapter eyebrow="entschieden" title="heruntergenommen." sunken>
          <p>{zuletzt(story.id)}</p>
          <WiederZeigen art="story" id={story.id} storyId={story.id} />
        </Chapter>
      )}

      {story.status === 'rejected' && !herunter && (
        <Chapter eyebrow="entschieden" sunken>
          <p>abgelehnt.</p>
        </Chapter>
      )}

      {kommentare.length > 0 && (
        <Wide label="kommentare">
          <h2 className={ui.blockTitle}>kommentare darunter</h2>
          <ul className={ui.rows} role="list">
            {kommentare.map((k) => (
              <li key={k.id} className={ui.row}>
                <div className={ui.rowStatic}>
                  <span className={ui.rowHead}>
                    <span className={ui.rowTitle}>
                      <Clubname name={k.pseudonym} />
                    </span>
                    <span className={ui.time}>{DATE_TIME.format(new Date(k.created_at))}</span>
                  </span>
                  <span className={ui.rowMeta}>
                    <span className={ui.status} data-status={k.status}>
                      {adminStand(k)}
                    </span>
                    {k.status === 'rejected' && zuletzt(k.id)}
                  </span>
                  <p className={ui.preview}>{k.body}</p>
                  {k.status === 'approved' ? (
                    <Aufklappen titel="herunternehmen" inZeile>
                      <Herunternehmen art="comment" id={k.id} storyId={story.id} />
                    </Aufklappen>
                  ) : (
                    <WiederZeigen art="comment" id={k.id} storyId={story.id} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Wide>
      )}

      <EndLink line="zurück" href="/mit-glied/admin/inbox" label="zur inbox" />
      </MemberPage>
    </ShellWrap>
  );
}

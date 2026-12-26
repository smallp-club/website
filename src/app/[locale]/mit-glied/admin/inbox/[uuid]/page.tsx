/**
 * /mit-glied/admin/inbox/[uuid] — Detail (V2, Plakat-Sprache).
 *
 * Wartend: durchlassen, ablehnen. Sperren hat eine eigene Seite und geht bei jedem Stand. Erschienen: bei einer Meldung
 * stehen lassen oder herunternehmen, sonst nur herunternehmen. Heruntergenommen: wieder zeigen.
 * Dasselbe gilt für die Kommentare darunter. Farbsprache MEMBER_SECURITY §7: durchlassen =
 * Turquoise, nicht durch = Sienna, sperren = Schwarz.
 */

import { notFound } from 'next/navigation';
import Link from 'next/link';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { KRISE, loadGemeldet, type Meldung } from '@/lib/members/aufgaben';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { AdminAuditLogRow, StoryCommentRow, StoryRow } from '@/lib/supabase/types';
import { istHeruntergenommen, PROMPT_OPTIONS } from '../../../erfahrungen/neu/story-types';
import { approveStoryAction } from '../actions';
import { Chapter, EndLink, Margin, PageHead, SubHead, Wide, pageStyles } from '@/components/v2/Page';
import { ShellWrap } from '../../../_components/MemberShell';
import { MemberPage } from '../../../_components/MemberPage';
import { ohneVermerk, zustimmungAn } from '@/lib/members/zustimmung';
import {
  adminStand,
  darfWieder,
  FEHLER,
  FREIGEBEN_ZU,
  GESPERRT_STAND,
  grundVon,
  OHNE_ZUSTIMMUNG,
  RUECKWEG,
  sperrenZiel,
  zustimmungLabel,
} from '../../_components/protokoll';
import { Aufklappen } from '@/components/v2/Aufklappen';
import { Ablehnen, Gelesen, Herunternehmen, WiederZeigen } from './Herunternehmen';
import ui from '../../_components/adminUi.module.css';
import styles from './detail.module.css';
import { Clubname } from '@/components/v2/Clubname';
import { fehlerKurz } from '@/lib/fehler';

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
  'id' | 'user_id' | 'pseudonym' | 'body' | 'status' | 'flags' | 'created_at' | 'approved_at'
>;
type ProtokollZeile = Pick<
  AdminAuditLogRow,
  'action' | 'target_id' | 'metadata' | 'created_at'
>;

interface PageProps {
  params: Promise<{ uuid: string }>;
  searchParams: Promise<{ fehler?: string; gesperrt?: string }>;
}

export default async function AdminInboxDetailPage({ params, searchParams }: PageProps) {
  const { uuid } = await params;
  const session = await requireAdminWithMfa(`/mit-glied/admin/inbox/${uuid}`);
  const { fehler, gesperrt } = await searchParams;

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { data, error } = await storiesTable
    .select('id, user_id, pseudonym, prompt_key, body, status, flags, age_range, created_at, approved_at')
    .eq('id', uuid)
    .maybeSingle();

  if (error) console.error('[admin-detail]', fehlerKurz(error));
  if (!data) notFound();

  const story = data as StoryRow;
  const isPending = story.status === 'pending';
  const erschienen = story.status === 'approved';
  const herunter = istHeruntergenommen(story);
  const zugestimmt = zustimmungAn('bericht', story.flags) !== null;
  /** Darf der Text überhaupt durch? Der Server prüft beides beim Durchlassen noch einmal. */
  const offen = SCHREIBEN_OFFEN && zugestimmt;
  const wieder = darfWieder('bericht', story);
  const rueckweg = wieder ? RUECKWEG.offen : RUECKWEG.zu;
  /** Das eigene Konto sperrt man nicht, und ohne Konto gibt es nichts zu sperren. */
  const sperrbar = (userId: string | null) => userId !== null && userId !== session.user.id;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;
  const [gemeldet, { data: commentData, error: commentError }] = await Promise.all([
    loadGemeldet(story.id),
    commentsTable
      .select('id, user_id, pseudonym, body, status, flags, created_at, approved_at')
      .eq('story_id', story.id)
      .neq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(200),
  ]);
  if (commentError) console.error('[admin-detail-comments]', fehlerKurz(commentError));
  const kommentare = (commentData ?? []) as KommentarZeile[];
  const meldungenZu = (id: string) => gemeldet?.find((g) => g.id === id)?.meldungen ?? [];
  const meldungen = meldungenZu(story.id);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  const { data: auditData, error: auditError } = await auditTable
    .select('action, target_id, metadata, created_at')
    .in('target_id', [story.id, ...kommentare.map((k) => k.id)])
    .order('created_at', { ascending: false })
    .limit(200);
  if (auditError) console.error('[admin-detail-audit]', fehlerKurz(auditError));
  const schritte = ((auditData ?? []) as ProtokollZeile[]).filter((z) => z.metadata?.schritt);
  const gelesen = schritte.some((s) => s.target_id === story.id && s.metadata!.schritt === 'gelesen');
  /** Die letzte Entscheidung, in einem Satz mit Zeit und Grund. */
  const zuletzt = (id: string) => {
    const z = schritte.find((s) => s.target_id === id && s.metadata!.schritt !== 'gelesen');
    if (!z) return null;
    const wann = DATE_TIME_LONG.format(new Date(z.created_at)).toLowerCase();
    if (z.metadata!.schritt === 'herunter') return `seit ${wann} nicht mehr zu lesen. grund: ${grundVon(z)}`;
    if (z.metadata!.schritt === 'abgelehnt') return `am ${wann} abgelehnt. grund: ${grundVon(z)}`;
    if (z.metadata!.schritt === 'wieder') return `am ${wann} wieder gezeigt.`;
    return `am ${wann} nach einer meldung geprüft und stehen gelassen.`;
  };

  // Solange „durchlassen“ gesperrt ist, steht „nicht durch“ hinter dem Aufklapper. Sonst wäre es der
  // einzige Knopf, und wer die Aufgabe loswerden will, lehnt ab.
  const durchlassen = (
    <SubmitButton
      variant="accent"
      loadingLabel="einen moment"
      disabled={!offen}
      formAction={approveStoryAction}
      formNoValidate
    >
      durchlassen
    </SubmitButton>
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
          <li>
            <span className={ui.flag}>{zustimmungLabel('bericht', story)}</span>
          </li>
          {ohneVermerk(story.flags).map((f) => (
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
        {gesperrt && GESPERRT_STAND[gesperrt] && (
          <p className={ui.notice} role="status">
            {GESPERRT_STAND[gesperrt]}
          </p>
        )}
        {!gemeldet && (
          <p className={ui.notice} role="alert">
            die meldungen laden gerade nicht. schau gleich nochmal rein.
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
              <Gruende meldungen={meldungen} />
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
          title={offen ? 'durchlassen oder nicht.' : 'der text wartet noch.'}
          sunken
        >
          <p>
            {offen ? (
              <>
                lässt du ihn durch, steht er sofort mit clubname unter{' '}
                <Link href="/stimmen" className={pageStyles.link}>
                  stimmen
                </Link>
                . herunternehmen kannst du ihn später immer noch. lässt du ihn nicht durch, sehen
                andere ihn nie, und das lässt sich nicht zurücknehmen.
              </>
            ) : zugestimmt ? (
              FREIGEBEN_ZU.bericht
            ) : (
              OHNE_ZUSTIMMUNG.bericht
            )}
          </p>
          {offen ? (
            <Ablehnen art="story" id={story.id} storyId={story.id}>
              {durchlassen}
            </Ablehnen>
          ) : (
            <>
              <div className={styles.actionRow}>{durchlassen}</div>
              <Aufklappen titel="nicht durch (endgültig)">
                <p className={ui.hint}>
                  lässt sich nicht zurücknehmen. wer den text geschrieben hat, liest dann, dass er
                  nicht freigegeben ist, und deinen grund.
                </p>
                <Ablehnen art="story" id={story.id} storyId={story.id} />
              </Aufklappen>
            </>
          )}
        </Chapter>
      )}

      {erschienen && meldungen.length > 0 && (
        <Chapter eyebrow="entscheiden" title="bleibt der bericht stehen?" sunken>
          <p>
            nimmst du ihn herunter, ist er sofort von der website weg. {rueckweg} lässt du ihn
            stehen, ist das hier erledigt.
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
            <p className={ui.hint}>er ist dann sofort von der website weg. {rueckweg}</p>
            <Herunternehmen art="story" id={story.id} storyId={story.id} />
          </Aufklappen>
        </Chapter>
      )}

      {herunter && (
        <Chapter eyebrow="entschieden" title="heruntergenommen." sunken>
          <p>{zuletzt(story.id)}</p>
          <WiederZeigen
            art="story"
            id={story.id}
            storyId={story.id}
            zugestimmt={wieder}
          />
        </Chapter>
      )}

      {story.status === 'rejected' && !herunter && (
        <Chapter eyebrow="entschieden" sunken>
          <p>{zuletzt(story.id) ?? 'abgelehnt.'}</p>
        </Chapter>
      )}

      {sperrbar(story.user_id) && (
        <Chapter eyebrow="das konto dahinter">
          <p>
            geht es um mehr als diesen text? dann kannst du{' '}
            <Link href={sperrenZiel(story.id)} className={pageStyles.link}>
              das konto sperren
            </Link>
            . was das löscht, liest du vorher.
          </p>
        </Chapter>
      )}

      {story.user_id === null && (
        <Chapter eyebrow="das konto dahinter">
          <p>das gibt es nicht mehr.</p>
        </Chapter>
      )}

      {kommentare.length > 0 && (
        <Wide label="kommentare">
          <h2 className={ui.blockTitle}>kommentare darunter</h2>
          <ul className={ui.rows} role="list">
            {kommentare.map((k) => {
              const gemeldetK = meldungenZu(k.id);
              const wiederK = darfWieder('resonanz', k);
              const hinweis = `er ist dann sofort weg. ${wiederK ? RUECKWEG.offen : RUECKWEG.zu}`;
              return (
                <li key={k.id} id={`kommentar-${k.id}`} className={[ui.row, ui.anker].join(' ')}>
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
                    {gemeldetK.length > 0 ? (
                      <>
                        <div>
                          <p className={ui.label}>
                            {gemeldetK.length === 1 ? 'gemeldet' : `${gemeldetK.length}-mal gemeldet`}
                          </p>
                          <Gruende meldungen={gemeldetK} />
                        </div>
                        <p className={ui.hint}>
                          nimmst du ihn herunter: {hinweis}
                        </p>
                        <Herunternehmen
                          art="comment"
                          id={k.id}
                          storyId={story.id}
                          meldungen={gemeldetK.map((m) => m.id)}
                        />
                      </>
                    ) : k.status === 'approved' ? (
                      <Aufklappen titel="herunternehmen" inZeile>
                        <p className={ui.hint}>{hinweis}</p>
                        <Herunternehmen art="comment" id={k.id} storyId={story.id} />
                      </Aufklappen>
                    ) : (
                      k.approved_at && (
                        <WiederZeigen
                          art="comment"
                          id={k.id}
                          storyId={story.id}
                          zugestimmt={wiederK}
                        />
                      )
                    )}
                    {sperrbar(k.user_id) && (
                      <p>
                        <Link href={sperrenZiel(story.id, k.id)} className={pageStyles.link}>
                          konto sperren
                        </Link>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Wide>
      )}

      <EndLink line="zurück" href="/mit-glied/admin/inbox" label="zur inbox" />
      </MemberPage>
    </ShellWrap>
  );
}

/** Was bei den offenen Meldungen steht, wie viele auch immer ohne Grund kamen. */
function Gruende({ meldungen }: { meldungen: Meldung[] }) {
  const mitGrund = meldungen.filter((m) => m.reason);
  const ohneGrund = meldungen.length - mitGrund.length;
  return (
    <>
      {mitGrund.map((m) => (
        <span key={m.id} className={styles.meldung}>
          „{m.reason}“
          <span className={styles.meldungZeit}>{DATE_TIME.format(new Date(m.reported_at))}</span>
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
    </>
  );
}

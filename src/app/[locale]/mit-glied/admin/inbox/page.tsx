/**
 * /mit-glied/admin/inbox — Kuratierungs-Inbox (V2, Plakat-Sprache).
 *
 * Oben gemeldete Berichte, dann wartende Kommentare (vormoderiert, direkt entscheiden), dann alle
 * Berichte, FLAG-HIGH zuerst, sonst Datum desc. Klick öffnet `/admin/inbox/[uuid]`.
 */

import Link from 'next/link';
import { KRISE, loadErledigt, loadGemeldet } from '@/lib/members/aufgaben';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { StoryCommentRow, StoryRow } from '@/lib/supabase/types';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { approveCommentAction, rejectCommentAction } from './actions';
import { excerpt, PROMPT_OPTIONS } from '../../erfahrungen/neu/story-types';
import { PageHead, Wide } from '@/components/v2/Page';
import { ShellWrap } from '../../_components/MemberShell';
import { MemberPage } from '../../_components/MemberPage';
import { adminStand, FEHLER, FREIGEBEN_ZU } from '../_components/protokoll';
import { Aufklappen } from './[uuid]/Aufklappen';
import { Gelesen } from './[uuid]/Herunternehmen';
import ui from '../_components/adminUi.module.css';
import { Clubname } from '@/components/v2/Clubname';

export const metadata = {
  title: 'admin · inbox.',
  description: 'kuratierungs-inbox für eingereichte erfahrungen.',
  robots: { index: false, follow: false },
};

const PROMPT_LABEL: Record<string, string> = Object.fromEntries(
  PROMPT_OPTIONS.map((p) => [p.key, p.label]),
);

const DATE_TIME = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});

export default async function AdminInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ fehler?: string }>;
}) {
  const session = await requireAdminWithMfa('/mit-glied/admin/inbox');
  const { fehler } = await searchParams;

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { data, error } = await storiesTable
    .select('id, pseudonym, prompt_key, body, status, flags, created_at, approved_at')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) console.error('[admin-inbox]', error);

  const rows: StoryRow[] = (data as StoryRow[]) ?? [];
  rows.sort((a, b) => {
    const aHigh = a.flags.some((f) => f.startsWith('flag_high:')) ? 0 : 1;
    const bHigh = b.flags.some((f) => f.startsWith('flag_high:')) ? 0 : 1;
    return aHigh - bHigh;
  });

  // Wartende Kommentare, älteste zuerst (wer zuerst schreibt, wird zuerst gelesen).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;
  const { data: commentData, error: commentError } = await commentsTable
    .select('id, story_id, pseudonym, body, flags, created_at, stories(body)')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(100);
  if (commentError) console.error('[admin-inbox-comments]', commentError);
  const pendingComments = (commentData ?? []) as Array<
    Pick<StoryCommentRow, 'id' | 'story_id' | 'pseudonym' | 'body' | 'flags' | 'created_at'> & {
      stories: { body: string } | null;
    }
  >;

  const [gemeldet, erledigt] = await Promise.all([loadGemeldet(), loadErledigt()]);

  return (
    <ShellWrap session={session} pageLabel="inbox">
      <MemberPage>
        <PageHead
          eyebrow="inbox"
          title="kuratieren."
          lead="gemeldetes zuerst, dann kommentare, dann alle berichte."
          size="klein"
        >
          {fehler && FEHLER[fehler] && (
            <p className={ui.notice} role="alert">
              {FEHLER[fehler]}
            </p>
          )}
        </PageHead>

        <Wide label="gemeldet">
          <div id="gemeldet" className={ui.anker}>
            <h2 className={ui.blockTitle}>gemeldet</h2>
            {!gemeldet ? (
              <p className={ui.notice} role="alert">
                die meldungen laden gerade nicht. schau gleich nochmal rein.
              </p>
            ) : gemeldet.length === 0 ? (
              <p className={ui.empty}>kein bericht ist gemeldet.</p>
            ) : (
              <ul className={ui.rows} role="list">
                {gemeldet.map(({ story, meldungen }) => {
                  const gruende = meldungen.flatMap((m) => m.reason ?? []);
                  return (
                    <li key={story.id} className={ui.row}>
                      <Link href={`/mit-glied/admin/inbox/${story.id}`} className={ui.rowLink}>
                        <span className={ui.rowHead}>
                          <span className={ui.rowTitle}>
                            <Clubname name={story.pseudonym} />
                          </span>
                          <span className={ui.time}>
                            {DATE_TIME.format(new Date(meldungen.at(-1)!.reported_at))}
                          </span>
                        </span>
                        <span className={ui.rowMeta}>
                          {meldungen.length === 1 ? 'einmal' : `${meldungen.length}-mal`} gemeldet.
                          im bericht: „{excerpt(story.body, 80)}“
                        </span>
                        <span className={ui.preview}>
                          {gruende.length === 0
                            ? 'ohne grund.'
                            : `grund: „${excerpt(gruende[0]!, 200)}“`}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Wide>

        <Wide label="kommentare">
          <div id="kommentare" className={ui.anker}>
            <h2 className={ui.blockTitle}>kommentare</h2>
            {pendingComments.length > 0 && !SCHREIBEN_OFFEN && (
              <p className={ui.blockLead}>{FREIGEBEN_ZU.kommentare}</p>
            )}
            {commentError ? (
              <p className={ui.notice} role="alert">
                die kommentare laden gerade nicht. schau gleich nochmal rein.
              </p>
            ) : pendingComments.length === 0 ? (
              <p className={ui.empty}>kein kommentar wartet.</p>
            ) : (
              <ul className={ui.rows} role="list">
                {pendingComments.map((c) => {
                  const hasHigh = c.flags.some((f) => f.startsWith('flag_high:'));
                  const storyBody = c.stories?.body ?? '';
                  const ablehnen = (
                    <form action={rejectCommentAction}>
                      <input type="hidden" name="comment_id" value={c.id} />
                      <SubmitButton variant="destructive" loadingLabel="einen moment">
                        nicht durch
                      </SubmitButton>
                    </form>
                  );
                  return (
                    <li key={c.id} className={ui.row} data-flag={hasHigh ? 'high' : undefined}>
                      <div className={ui.rowStatic}>
                        <span className={ui.rowHead}>
                          <span className={ui.rowTitle}>
                            <Clubname name={c.pseudonym} />
                          </span>
                          <span className={ui.time}>
                            {DATE_TIME.format(new Date(c.created_at))}
                          </span>
                        </span>
                        <span className={ui.rowMeta}>
                          <Link href={`/mit-glied/admin/inbox/${c.story_id}`}>
                            zu: „{storyBody.length > 80 ? storyBody.slice(0, 80) + '…' : storyBody}“
                          </Link>
                        </span>
                        {c.flags.length > 0 && (
                          <span className={ui.flags}>
                            {c.flags.map((f) => (
                              <span
                                key={f}
                                className={ui.flag}
                                data-level={f.startsWith('flag_high:') ? 'high' : 'low'}
                              >
                                {f.replace('flag_high:', '').replace('flag_low:', '')}
                              </span>
                            ))}
                          </span>
                        )}
                        <p className={ui.preview}>{c.body}</p>
                        {c.flags.includes(KRISE) && erledigt && !erledigt.has(c.id) && (
                          <Gelesen art="comment" id={c.id} storyId={c.story_id} />
                        )}
                        <div className={ui.decide}>
                          {SCHREIBEN_OFFEN && ablehnen}
                          <form action={approveCommentAction}>
                            <input type="hidden" name="comment_id" value={c.id} />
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
                          <Aufklappen titel="nicht durch (endgültig)" inZeile>
                            <p className={ui.hint}>
                              lässt sich nicht zurücknehmen. wer den kommentar geschrieben hat,
                              sieht ihn dann selbst nicht mehr.
                            </p>
                            {ablehnen}
                          </Aufklappen>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Wide>

        <Wide label="berichte">
          <div id="berichte" className={ui.anker}>
            <h2 className={ui.blockTitle}>berichte</h2>
            {error ? (
              <p className={ui.notice} role="alert">
                die berichte laden gerade nicht. schau gleich nochmal rein.
              </p>
            ) : rows.length === 0 ? (
              <p className={ui.empty}>nichts zu tun. noch keine berichte eingereicht.</p>
            ) : (
              <ul className={ui.rows} role="list">
                {rows.map((row) => {
                  const hasHigh = row.flags.some((f) => f.startsWith('flag_high:'));
                  return (
                    <li key={row.id} className={ui.row} data-flag={hasHigh ? 'high' : undefined}>
                      <Link href={`/mit-glied/admin/inbox/${row.id}`} className={ui.rowLink}>
                        <span className={ui.rowHead}>
                          <span className={ui.rowTitle}>
                            <Clubname name={row.pseudonym} />
                          </span>
                          <span className={ui.time}>
                            {DATE_TIME.format(new Date(row.created_at))}
                          </span>
                        </span>
                        <span className={ui.rowMeta}>
                          <span className={ui.prompt}>
                            {PROMPT_LABEL[row.prompt_key] ?? row.prompt_key}
                          </span>
                          <span className={ui.status} data-status={row.status}>
                            {adminStand(row)}
                          </span>
                        </span>
                        {row.flags.length > 0 && (
                          <span className={ui.flags}>
                            {row.flags.map((f) => (
                              <span
                                key={f}
                                className={ui.flag}
                                data-level={f.startsWith('flag_high:') ? 'high' : 'low'}
                              >
                                {f.replace('flag_high:', '').replace('flag_low:', '')}
                              </span>
                            ))}
                          </span>
                        )}
                        <span className={ui.preview}>
                          {row.body.length > 200 ? row.body.slice(0, 200) + '…' : row.body}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Wide>
      </MemberPage>
    </ShellWrap>
  );
}

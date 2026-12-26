import Link from 'next/link';
import { requireMember } from '@/lib/members/auth';
import { loadEcho } from '@/lib/members/resonance';
import { SCHREIBEN_OFFEN, SCHREIBEN_ZU } from '@/lib/members/schreiben';
import { loadOwnStories } from '@/lib/members/stories';
import { echoSaetze } from '@/components/v2/Bericht';
import { Chapter, Notice, PageHead, pageStyles } from '@/components/v2/Page';
import { ShellWrap } from '../_components/MemberShell';
import { MemberPage } from '../_components/MemberPage';
import {
  excerpt,
  PROMPT_LABEL,
  PROMPT_OPTIONS,
  standLabel,
  STORY_BODY_MAX,
  STORY_BODY_MIN,
} from './neu/story-types';
import { PaperSkin } from '@/components/v2/PaperSkin';
import { Tape } from '@/components/v2/Tape';
import styles from './erfahrungen.module.css';
import { Clubname } from '@/components/v2/Clubname';
import { MACHER } from '@/content/macher';

export const metadata = {
  title: 'berichte.',
  description: 'deine eingereichten berichte.',
  robots: { index: false, follow: false },
};

const DATE_FORMAT = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

export default async function ErfahrungenListePage({
  searchParams,
}: {
  searchParams: Promise<{ zurueckgezogen?: string }>;
}) {
  const { zurueckgezogen } = await searchParams;
  const session = await requireMember();
  const { user, profile } = session;
  const stories = await loadOwnStories(user.id);
  const erschienen = stories?.filter((s) => s.status === 'approved').map((s) => s.id) ?? [];
  const echo = await loadEcho(session, erschienen);

  return (
    <ShellWrap session={session} pageLabel="berichte">
      <MemberPage>
        <PageHead
          eyebrow="berichte"
          size="klein"
          title={SCHREIBEN_OFFEN ? 'schreib’s auf. einer liest mit.' : 'deine berichte.'}
          lead={
            SCHREIBEN_OFFEN
              ? `ein satzanfang, dein text, dein clubname. ${MACHER} vom club liest jeden bericht, bevor er unter „stimmen“ erscheint. deine mail-adresse steht nirgends.`
              : SCHREIBEN_ZU
          }
        >
          {zurueckgezogen === '1' && (
            <Notice eyebrow="zurückgezogen" title="dein bericht ist weg.">
              wir haben ihn gelöscht. stand er unter stimmen, ist er auch da weg.
            </Notice>
          )}
        </PageHead>

        {SCHREIBEN_OFFEN && (
          <Chapter eyebrow="fang hier an" title="such dir einen satzanfang aus.">
            <ul className={styles.prompts}>
              {PROMPT_OPTIONS.map((p, i) => (
                <li key={p.key}>
                  <Link
                    href={`/mit-glied/erfahrungen/neu?prompt=${p.key}`}
                    className={styles.prompt}
                  >
                    <Tape seed={i} />
                    <span className={styles.promptText}>{p.label}</span>
                    <span className={styles.promptGo}>weiterschreiben →</span>
                    <PaperSkin seed={151 + i} sheen={false} />
                  </Link>
                </li>
              ))}
            </ul>
            <ul className={styles.facts}>
              <li>
                {STORY_BODY_MIN} bis {STORY_BODY_MAX} zeichen. ein paar sätze reichen.
              </li>
              <li>
                darunter steht{' '}
                <strong>
                  <Clubname name={profile.pseudonym} />
                </strong>
                , sonst nichts.
              </li>
              <li>kein bericht ist zu klein oder zu banal.</li>
            </ul>
          </Chapter>
        )}

        <Chapter
          eyebrow="deine texte"
          title={stories?.length === 0 ? 'noch nichts von dir.' : 'was du geschrieben hast.'}
          sunken
        >
          {stories === null ? (
            <p>deine berichte laden gerade nicht. weg sind sie nicht, schau gleich nochmal rein.</p>
          ) : stories.length === 0 ? (
            <p>
              {SCHREIBEN_OFFEN
                ? 'der erste satz ist der schwerste. danach schreibt es sich fast von allein. und wenn du erst lesen willst:'
                : 'lesen kannst du schon:'}{' '}
              <Link href="/stimmen" className={pageStyles.link}>
                was andere geschrieben haben
              </Link>
              .
            </p>
          ) : (
            <ul className={styles.own}>
              {stories.map((s) => (
                <li key={s.id}>
                  <Link href={`/mit-glied/erfahrungen/${s.id}`} className={styles.ownItem}>
                    <span className={styles.ownHead}>
                      <span className={styles.ownPrompt}>{PROMPT_LABEL[s.prompt_key]}</span>
                      <span className={styles.ownStatus} data-status={s.status}>
                        {standLabel(s)}
                      </span>
                    </span>
                    <span className={styles.ownBody}>{excerpt(s.body)}</span>
                    {echo[s.id] && (
                      <span className={styles.ownEcho}>{echoSaetze(echo[s.id]!).join(' ')}</span>
                    )}
                    <span className={styles.ownDate}>
                      {DATE_FORMAT.format(new Date(s.created_at)).toLowerCase()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!!stories?.length && (
            <p>
              <Link href="/stimmen" className={pageStyles.link}>
                lesen, was andere geschrieben haben
              </Link>
            </p>
          )}
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

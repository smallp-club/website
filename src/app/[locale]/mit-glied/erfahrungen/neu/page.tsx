/**
 * /mit-glied/erfahrungen/neu — Erfahrungsbericht einreichen.
 *
 * V2-Plakat-Sprache: kompakter Wand-Kopf, darunter das Formular mit den
 * fünf Satzanfängen als Zettel. Cooldown-Hinweis als eigener Kopf.
 */

import Link from 'next/link';
import { requireMember, type MemberSession } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN, SCHREIBEN_ZU } from '@/lib/members/schreiben';
import { Chapter, PageHead, pageStyles } from '@/components/v2/Page';
import { ShellWrap } from '../../_components/MemberShell';
import { MemberPage } from '../../_components/MemberPage';
import { StoryForm } from './_components/StoryForm';
import { PROMPT_OPTIONS } from './story-types';
import { MACHER } from '@/content/macher';

export const metadata = {
  title: 'erfahrungsbericht schreiben.',
  description: 'erfahrungsbericht für /stimmen einreichen.',
  robots: { index: false, follow: false },
};

const HOUR_FORMAT = new Intl.DateTimeFormat('de-DE', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});
const DATE_FORMAT = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Berlin',
});

export default async function ErfahrungNeuPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string | string[] }>;
}) {
  const session = await requireMember();
  const { profile } = session;
  if (!SCHREIBEN_OFFEN) return <ZuNotice session={session} />;

  const { prompt } = await searchParams;
  const initialPrompt =
    typeof prompt === 'string' && PROMPT_OPTIONS.some((p) => p.key === prompt) ? prompt : undefined;

  if (profile.first_submission_allowed_at) {
    const allowedAt = new Date(profile.first_submission_allowed_at);
    if (allowedAt.getTime() > Date.now()) {
      return <CooldownNotice session={session} allowedAt={allowedAt} />;
    }
  }

  return (
    <ShellWrap session={session} pageLabel="neuer bericht">
      <MemberPage>
        <PageHead
          eyebrow="neuer bericht"
          size="klein"
          title="dein text. ein satzanfang, der rest bist du."
          lead={`zwischen 80 und 1500 zeichen. dein clubname steht darunter, das alter ist freiwillig. ${MACHER} vom club liest jeden text. erscheint deiner, kann ihn jeder lesen, und er bleibt stehen, auch wenn du dein konto löschst. soll er weg, schreib uns vorher.`}
        />
        <StoryForm pseudonym={profile.pseudonym} initialPrompt={initialPrompt} />
      </MemberPage>
    </ShellWrap>
  );
}

/** Solange Schreiben zu ist: der Grund, und wo es weitergeht. */
function ZuNotice({ session }: { session: MemberSession }) {
  return (
    <ShellWrap session={session} pageLabel="neuer bericht">
      <MemberPage>
        <PageHead
          eyebrow="gerade zu"
          size="klein"
          title="schreiben geht gerade nicht."
          lead={SCHREIBEN_ZU}
        />
        <Chapter eyebrow="bis dahin">
          <p>lesen und reagieren kannst du weiter.</p>
          <p>
            <Link href="/stimmen" className={pageStyles.link}>
              was andere geschrieben haben
            </Link>
          </p>
          <p>
            <Link href="/mit-glied/eingang" className={pageStyles.link}>
              zurück zur übersicht
            </Link>
          </p>
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

function CooldownNotice({ session, allowedAt }: { session: MemberSession; allowedAt: Date }) {
  const dateLabel = DATE_FORMAT.format(allowedAt).toLowerCase();
  const timeLabel = HOUR_FORMAT.format(allowedAt);

  return (
    <ShellWrap session={session} pageLabel="neuer bericht">
      <MemberPage>
        <PageHead
          eyebrow="noch nicht"
          size="klein"
          title="kurz raum, anzukommen."
          lead={
            <>
              dein erster bericht klappt 24 stunden nach anmeldung. das ist kein
              misstrauen, das ist eine kleine pause. komm wieder ab{' '}
              <strong>
                {dateLabel}, {timeLabel}
              </strong>
              .
            </>
          }
        />
        <Chapter eyebrow="bis dahin">
          <p>
            <Link href="/mit-glied/eingang" className={pageStyles.link}>
              zurück zur übersicht →
            </Link>
          </p>
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

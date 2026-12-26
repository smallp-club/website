/** Der eigene Bericht ohne Shell und Login, damit /preview/mitglied ihn zeigen kann. */

import Link from 'next/link';
import type { Echo, StoryResonance as Resonance } from '@/lib/members/resonance-shared';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import type { OwnStory } from '@/lib/members/stories';
import { Absender, Bericht, EchoText, echoSaetze } from '@/components/v2/Bericht';
import { Chapter, PageHead, Pair, pageStyles } from '@/components/v2/Page';
import { StoryResonance } from '../../../stimmen/_components/StoryResonance';
import { Mail } from '@/components/v2/Mail';
import { istHeruntergenommen, PROMPT_LABEL } from '../neu/story-types';
import styles from '../erfahrungen.module.css';
import { MACHER } from '@/content/macher';

const TAG = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

interface BerichtContentProps {
  story: OwnStory;
  echo?: Echo;
  /** Kommentare, nur bei erschienenen Berichten. */
  resonance?: Resonance;
  lockedUntil: string | null;
  /** Warum er nicht mehr zu lesen ist, nur bei heruntergenommenen Berichten. */
  grund?: string | null;
}

export function BerichtContent({
  story,
  echo,
  resonance,
  lockedUntil,
  grund,
}: BerichtContentProps) {
  const erschienen = story.status === 'approved';
  const herunter = istHeruntergenommen(story);
  const datum = TAG.format(new Date(story.approved_at ?? story.created_at)).toLowerCase();
  return (
    <>
      <PageHead
        eyebrow="berichte"
        size="klein"
        title="dein bericht."
        lead={
          erschienen
            ? 'er steht unter stimmen. dort kann ihn jeder lesen, auch ohne konto.'
            : story.status === 'pending'
              ? `er liegt bei ${MACHER} vom club. andere sehen ihn noch nicht.`
              : herunter
                ? `er stand unter stimmen. ${MACHER} vom club hat ihn heruntergenommen, andere sehen ihn nicht mehr.`
                : `${MACHER} vom club hat ihn nicht freigegeben. andere sehen ihn nicht.`
        }
      />

      <Pair>
        <Chapter>
          <Bericht
            seed={0}
            satzanfang={PROMPT_LABEL[story.prompt_key]}
            text={story.body}
            fuss={<Absender name={story.pseudonym} datum={datum} />}
            echo={echo}
          />
        </Chapter>
        <Chapter
          id="echo"
          title={
            echo
              ? echoSaetze(echo)[0]
              : erschienen
                ? 'noch klebt nichts dran.'
                : herunter
                  ? grund
                    ? 'warum er nicht mehr da steht.'
                    : 'frag uns nach dem grund.'
                  : undefined
          }
        >
          {echo ? (
            <EchoText echo={echo} />
          ) : herunter ? (
            <>
              {grund && <p>{grund}</p>}
              <p>
                siehst du das anders oder willst du was dazu wissen? schreib an{' '}
                <a href="mailto:hello@smallp.club" className={pageStyles.link}>
                  <Mail an="hello" />
                </a>
                . der bericht bleibt für dich gespeichert.
              </p>
            </>
          ) : (
            <p>
              {erschienen
                ? SCHREIBEN_OFFEN
                  ? 'reagiert ein mit-glied auf deinen bericht, klebt hier ein zettel. wer nur liest, hinterlässt nichts.'
                  : 'reagieren geht gerade nicht. sobald es wieder geht und jemand reagiert, klebt hier ein zettel.'
                : story.status === 'pending'
                  ? `${MACHER} liest jeden bericht vorab. nicht jeder erscheint.`
                  : `${SCHREIBEN_OFFEN ? 'du kannst einen neuen schreiben. ' : ''}der hier bleibt für dich gespeichert.`}
            </p>
          )}
          <p className={styles.wege}>
            {erschienen && (
              <Link href="/stimmen" className={pageStyles.link}>
                unter stimmen ansehen
              </Link>
            )}
            {story.status === 'rejected' && SCHREIBEN_OFFEN && (
              <Link href="/mit-glied/erfahrungen/neu" className={pageStyles.link}>
                neuen bericht schreiben
              </Link>
            )}
            <Link href="/mit-glied/erfahrungen" className={pageStyles.link}>
              alle deine berichte
            </Link>
          </p>
        </Chapter>
      </Pair>

      {resonance && (
        <Chapter id="kommentare" title="was andere dazu schreiben." sunken>
          <StoryResonance
            storyId={story.id}
            initial={resonance}
            lockedUntil={lockedUntil}
            eigener
          />
        </Chapter>
      )}
    </>
  );
}

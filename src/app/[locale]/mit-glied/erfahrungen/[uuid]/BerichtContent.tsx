/** Der eigene Bericht ohne Shell und Login, damit /preview/mitglied ihn zeigen kann. */

import Link from 'next/link';
import type { Echo, StoryResonance as Resonance } from '@/lib/members/resonance-shared';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import type { OwnStory } from '@/lib/members/stories';
import { Absender, Bericht, EchoText, echoSaetze } from '@/components/v2/Bericht';
import { Chapter, PageHead, Pair, pageStyles } from '@/components/v2/Page';
import { StoryResonance } from '../../../stimmen/_components/StoryResonance';
import { Mail } from '@/components/v2/Mail';
import { brauchtZustimmung, istHeruntergenommen, PROMPT_LABEL } from '../neu/story-types';
import { Nachfrage } from './Nachfrage';
import { Zurueckziehen } from './Zurueckziehen';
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
  /** Darf der Club schon Kommentare und Reaktionen dieses Mit-glieds speichern? */
  zugestimmt: boolean;
  /** Warum er abgelehnt oder heruntergenommen ist. Fehlt bei alten. */
  grund?: string | null;
}

export function BerichtContent({
  story,
  echo,
  resonance,
  lockedUntil,
  zugestimmt,
  grund,
}: BerichtContentProps) {
  const erschienen = story.status === 'approved';
  const abgelehnt = story.status === 'rejected';
  const herunter = istHeruntergenommen(story);
  const fragen = brauchtZustimmung(story);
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
                : abgelehnt
                  ? !grund
                    ? 'frag uns nach dem grund.'
                    : herunter
                      ? 'warum er nicht mehr da steht.'
                      : 'warum er nicht erscheint.'
                  : fragen
                    ? 'darf er erscheinen?'
                    : undefined
          }
        >
          {echo ? (
            <EchoText echo={echo} />
          ) : abgelehnt ? (
            <>
              {grund && <p>{grund}</p>}
              <p>
                siehst du das anders oder willst du was dazu wissen? schreib an{' '}
                <a href="mailto:hello@smallp.club" className={pageStyles.link}>
                  <Mail an="hello" />
                </a>
                . was du noch tun kannst, steht in den{' '}
                <Link href="/hausregeln#widerspruch" className={pageStyles.link}>
                  hausregeln
                </Link>
                . der bericht bleibt für dich gespeichert, bis du ihn zurückziehst.
              </p>
            </>
          ) : fragen ? (
            <p>
              als du ihn geschrieben hast, haben wir dich nicht gefragt, ob wir ihn zeigen dürfen. das
              holen wir jetzt nach. bisher sehen andere ihn nicht. sagst du ja, liest {MACHER} ihn und entscheidet. ohne dein ja
              erscheint er nicht. willst du ihn nicht mehr, zieh ihn unten zurück.
            </p>
          ) : (
            <p>
              {erschienen
                ? SCHREIBEN_OFFEN
                  ? 'reagiert ein mit-glied auf deinen bericht, klebt hier ein zettel. wer nur liest, hinterlässt nichts.'
                  : 'reagieren geht gerade nicht. sobald es wieder geht und jemand reagiert, klebt hier ein zettel.'
                : `${MACHER} liest jeden bericht vorab. nicht jeder erscheint.`}
            </p>
          )}
          {story.status === 'pending' && <Nachfrage storyId={story.id} offen={fragen} />}
          <p className={styles.wege}>
            {erschienen && (
              <Link href="/stimmen" className={pageStyles.link}>
                unter stimmen ansehen
              </Link>
            )}
            {abgelehnt && SCHREIBEN_OFFEN && (
              <Link href="/mit-glied/erfahrungen/neu" className={pageStyles.link}>
                neuen bericht schreiben
              </Link>
            )}
            <Link href="/mit-glied/erfahrungen" className={pageStyles.link}>
              alle deine berichte
            </Link>
          </p>
          <Zurueckziehen storyId={story.id}>
            <p>
              {erschienen
                ? 'dann löschen wir ihn sofort, mit allen reaktionen und kommentaren darunter. zurückholen können wir ihn nicht. was andere kopiert haben oder eine suchmaschine noch gespeichert hat, können wir nicht löschen.'
                : 'dann löschen wir ihn sofort. zurückholen können wir ihn nicht.'}
              {(herunter || grund) &&
                ` der grund, warum ${herunter ? 'er heruntergenommen ist' : 'wir ihn nicht freigegeben haben'}, bleibt in unserem protokoll.`}
            </p>
            {story.zugestimmtAm && (
              <p className={pageStyles.fine}>
                zugestimmt hast du am {TAG.format(new Date(story.zugestimmtAm)).toLowerCase()}. ziehst du ihn
                zurück, gilt das nicht mehr.
              </p>
            )}
          </Zurueckziehen>
        </Chapter>
      </Pair>

      {resonance && (
        <Chapter id="kommentare" title="was andere dazu schreiben." sunken>
          <StoryResonance
            storyId={story.id}
            initial={resonance}
            lockedUntil={lockedUntil}
            zugestimmt={zugestimmt}
            eigener
          />
        </Chapter>
      )}
    </>
  );
}

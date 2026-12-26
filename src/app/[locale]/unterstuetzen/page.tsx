/**
 * /unterstuetzen — Direkt-Verweis statt Pass-through (V2, Satzspiegel).
 *
 * Doktrin: docs/project/FUNDING_CONCEPT.md. Kein Beitrittsweg (entscheidungen.md #8).
 * Die Empfänger stehen bis zur Zusage ohne Logo.
 * Outbound-Links: noopener noreferrer + referrerPolicy no-referrer.
 */

import { LinkButton } from '@/components/primitives/LinkButton';
import { Chapter, EndLink, Note, Page, PageHead, Pair, Wide, pageStyles } from '@/components/v2/Page';
import { PaperSkin } from '@/components/v2/PaperSkin';
import styles from './unterstuetzen.module.css';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/unterstuetzen',
  title: 'unterstützen.',
  description:
    'wir nehmen kein geld an. spenden gehen direkt an bundesforum männer und lag jungen*arbeit nrw.',
});

const RECIPIENTS = [
  {
    name: 'Bundesforum Männer',
    place: 'bundesweit · berlin',
    text: 'macht politik für jungen, männer und väter, und für gleichstellung. gemeinnützig.',
    url: 'https://bundesforum-maenner.de/spenden/',
  },
  {
    name: 'LAG Jungen*arbeit NRW',
    place: 'dortmund · ruhrgebiet',
    text: 'arbeitet mit jungen daran, was mannsein alles heißen kann. offen für queere jungen, an keine kirche gebunden. gemeinnützig.',
    url: 'https://lagjungenarbeit.de/verein/unterstuetzen/spenden',
  },
];

export default function UnterstuetzenPage() {
  return (
    <Page>
      <PageHead
        eyebrow="unterstützen"
        place="beton"
        title="spende direkt an die, die die arbeit machen."
        lead="wir reden hier über penisse und nehmen dafür kein geld. diese zwei organisationen machen sich für jungen und männer stark."
      />

      <Wide
        title="zwei organisationen. du wählst."
        lead="beide sind gemeinnützig. der knopf führt direkt zu ihrer spendenseite."
      >
        <ul className={styles.cards} role="list">
          {RECIPIENTS.map((org, i) => (
            <li key={org.name} className={styles.card} data-poster="">
              <p className={styles.place}>{org.place}</p>
              <h3 className={styles.name}>{org.name}</h3>
              <p className={styles.text}>{org.text}</p>
              <LinkButton
                className={styles.cta}
                href={org.url}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
              >
                zur spendenseite
                <span className={pageStyles.srOnly}> von {org.name} (öffnet neues fenster)</span>
              </LinkButton>
              <PaperSkin seed={111 + i} />
            </li>
          ))}
        </ul>
        <Note>externe links. du verlässt smallp.club, und wir sehen nicht, wohin du klickst.</Note>
      </Wide>

      <Pair>
        <Chapter title="warum nicht an uns?">
          <p>
            small p club soll sich mal über sticker und kleidung tragen. spenden nehmen wir keine.
          </p>
          <p>
            beratung, bildung und politik für jungen und männer machen andere, seit jahren. dorthin
            gehört dein geld, ohne umweg über uns.
          </p>
        </Chapter>
        <Chapter title="was wir davon haben? nichts.">
          <p>
            in deiner überweisung tauchen wir nicht auf. eine spendenbilanz gibt es bei uns nicht,
            weil kein euro über uns läuft.
          </p>
          <p>du willst regelmäßig spenden oder brauchst eine quittung? frag direkt dort nach.</p>
        </Chapter>
      </Pair>

      <EndLink
        line="dabei sein kostet nichts. du brauchst nur eine mail."
        href="/mit-glied"
        label="mit-glied werden"
      />
    </Page>
  );
}

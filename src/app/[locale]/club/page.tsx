/**
 * /club — Mission-Page (V2, Satzspiegel).
 *
 * Herkunft, Haltung, Abgrenzung und Crew hängen als Plakate in der Unterführung
 * (chapters.ts). Direkt danach der Beitritt mit der Hilfe-Zeile, dann Umfrage, Sticker,
 * Instagram. Die Memberzahl steht nur im Footer, nie neben dem Formular
 * (entscheidungen.md #9).
 */

import { Beitritt } from '@/components/v2/Beitritt';
import { Hilfe } from '@/components/v2/Hilfe';
import {
  Chapter,
  EndLink,
  Margin,
  Note,
  Page,
  PageHead,
  Pair,
  Wide,
  pageStyles,
} from '@/components/v2/Page';
import { Tunnel } from '@/components/v2/Wall3d';
import { CHAPTERS } from './chapters';
import { INSTAGRAM, INSTAGRAM_URL, ORG_ID, jsonLd, webPageNode, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/club',
  title: 'club.',
  description:
    'wer hinter small p club steht: ein club gegen den vergleichsdruck rund um penisgröße und körperbild. ohne therapie, ohne belehrung, ohne maßband.',
});

export default async function ClubPage() {
  return (
    <Page>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            ...webPageNode('/club', 'club.', 'AboutPage', { about: { '@id': ORG_ID } }),
          }),
        }}
      />
      <PageHead
        eyebrow="club"
        title="ein club ohne maßband."
        lead="small p club ist für alle, die den stillen vergleich satthaben, den männer seit der umkleide mit sich rumtragen. hier musst du nichts beweisen."
      />

      <Tunnel chapters={CHAPTERS} label="wie es anfing, was wir wollen, wer dahinter steht" />

      <Beitritt lead="einen kleinen penis brauchst du dafür nicht. freundin, vater, lehrerin, kumpel: der club ist für alle, die den druck leiser machen wollen." />

      <Wide label="hilfe">
        <Hilfe />
      </Wide>

      <Chapter
        title="die meisten frauen sind zufrieden. viele männer nicht."
        aside={
          <Margin label="quelle">
            Lever, Frederick &amp; Peplau, Psychology of Men &amp; Masculinity, 2006, n=52.031
          </Margin>
        }
      >
        <p>
          in einer großen online-umfrage waren 85 prozent der frauen mit der penisgröße ihres
          partners zufrieden. von den männern waren es mit ihrer eigenen nur 55 prozent.
        </p>
        <p>geredet wird darüber kaum. hier schon.</p>
      </Chapter>

      <Pair>
        <Chapter title="erst der sticker, dann der club.">
          <p>
            nach dem abend gab es sticker, ein kleines p zum aufkleben. aus dem zeichen wurde eine
            haltung, aus der haltung dieser club.
          </p>
          <Note>
            die beiden fotos auf den plakaten hat eine ki gemacht. den abend gab es wirklich.
          </Note>
        </Chapter>
        <Chapter title="auch auf instagram.">
          <p>
            bilder und sätze aus dem club. ratschläge gibt es dort keine, motivationssprüche auch
            nicht. wir zählen keine klicks und setzen kein pixel.
          </p>
          <p>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className={pageStyles.link}
            >
              {INSTAGRAM}
              <span className={pageStyles.srOnly}> auf instagram (öffnet neues fenster)</span>
            </a>
          </p>
        </Chapter>
      </Pair>

      <EndLink
        line="dabei sein kostet nichts. du brauchst nur eine mail."
        href="/mit-glied"
        label="mit-glied werden"
        oder={{ text: 'oder lies erst mal,', href: '/stimmen', label: 'was andere erzählen' }}
      />
    </Page>
  );
}

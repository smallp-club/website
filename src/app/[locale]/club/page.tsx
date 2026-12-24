/**
 * /club — Mission-Page (V2, Satzspiegel).
 *
 * Herkunft, Haltung, Abgrenzung und Crew hängen als Plakate in der Unterführung
 * (chapters.ts), danach Memberzahl, Beitritt, Instagram.
 * Die Memberzahl steht hier und im Footer, nie neben dem Formular
 * (entscheidungen.md #9). Texte: Lene, lene.md §1.
 */

import { Chapter, JoinBlock, Margin, Note, Page, PageHead } from '@/components/v2/Page';
import { Tunnel } from '@/components/v2/Wall3d';
import { getCachedMemberCount } from '@/lib/members/cached-count';
import { memberCountVoice } from '@/lib/members/count';
import { CHAPTERS } from './chapters';
import styles from './page.module.css';
import { ORG_ID, jsonLd, webPageNode, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/club',
  title: 'club.',
  description:
    'wer hinter small p club steht: ein club gegen den vergleichsdruck rund um penisgröße und körperbild. ohne therapie, ohne belehrung, ohne maßband.',
});

export default async function ClubPage() {
  let count = 0;
  try {
    count = await getCachedMemberCount();
  } catch {
    count = 0;
  }
  const countTitle =
    count === 1 ? 'ein mit-glied. bisher.' : count > 1 ? `${count.toLocaleString('de-DE')} mit-glieder. bisher.` : null;
  const countVoice = memberCountVoice(count);

  return (
    <Page>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: jsonLd({
          '@context': 'https://schema.org',
          ...webPageNode('/club', 'club.', 'AboutPage', { about: { '@id': ORG_ID } }),
        }) }}
      />
      <PageHead
        eyebrow="club"
        title="ein club ohne maßband."
        lead="small p club ist eine bewegung gegen den stillen vergleich, den männer seit der umkleide mit sich herumtragen. hier musst du nichts beweisen."
      />

      <Tunnel chapters={CHAPTERS} label="wie es anfing, was wir wollen, wer dahinter steht" />

      <Chapter eyebrow="nach dem abend">
        <p>
          danach gab es sticker, ein kleines p zum aufkleben. aus dem zeichen wurde eine haltung,
          aus der haltung dieser club.
        </p>
        <p className={styles.tagline}>no measure, no pressure.</p>
        <Note>
          wenn es dir gerade richtig schlecht geht: telefonseelsorge, 0800 111 0 111. anonym,
          kostenlos, rund um die uhr.
        </Note>
      </Chapter>

      {countTitle && (
        <Chapter
          nr="05"
          eyebrow="wie viele wir sind"
          title={countTitle}
          aside={
            <Margin label="quelle">
              Lever, Frederick &amp; Peplau, Psychology of Men &amp; Masculinity, 2006, n=52.031
            </Margin>
          }
        >
          <p>
            nur 55 prozent der männer sind mit ihrer größe zufrieden. bei den partnerinnen sind es
            85 prozent.
          </p>
          <p>
            fast die hälfte der männer ist mit sich unzufrieden. ihre partnerinnen meistens nicht.
            zwischen diesen zahlen liegt das schweigen, um das es uns geht.
          </p>
          {countVoice && <Note>{countVoice}</Note>}
        </Chapter>
      )}

      <JoinBlock
        nr={countTitle ? '06' : '05'}
        title="wenn du die haltung teilst, gehörst du dazu."
        lead="betroffen musst du dafür nicht sein. freundin, vater, lehrerin, kumpel: der club ist für alle, die den druck leiser machen wollen."
        turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
      />

      <Chapter nr={countTitle ? '07' : '06'} eyebrow="auch hier">
        <p className={styles.insta}>
          <a
            href="https://www.instagram.com/smallpclub"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className={styles.instaLink}
          >
            @smallpclub auf instagram
            <span className={styles.srOnly}> (öffnet neues fenster)</span>
          </a>
        </p>
        <p>bilder und sätze aus dem club. ratschläge gibt es dort keine, motivationssprüche auch nicht.</p>
        <Note>externer link. wir setzen kein pixel und zählen keine klicks. dein klick verlässt smallp.club.</Note>
      </Chapter>
    </Page>
  );
}

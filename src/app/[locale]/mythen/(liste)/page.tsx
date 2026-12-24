/**
 * /mythen — Index (V2, Satzspiegel). Kein Formular, nur Textlink (entscheidungen.md #8).
 */

import { Chapter, EndLink, Page, PageHead, Points, type Point } from '@/components/v2/Page';
import { MythList } from '@/components/v2/MythList';
import { MYTHS, MYTH_COUNT_WORD as N } from '@/content/data/myths';
import { absoluteUrl, jsonLd, webPageNode, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/mythen',
  title: 'mythen.',
  description:
    `${N} mythen über penisgröße, ${N} fakten dagegen. jede zahl mit studie, autor, jahr und stichprobe. ruhig erklärt, ohne belehrung.`,
});

/** Schlagzeilen-Check (Kethe-Freigabe 2026-11-14, docs/content/MEDIENBILD.md).
 *  heute.at-Beispiel am 14.11. im Original wörtlich geprüft (Tippfehler „Nichtmehr“ ist original). */
const FRAGEN: Point[] = [
  { lead: 'gemessen oder geschätzt?', text: 'umfragen und „google-daten“ messen nichts. sie sammeln, was leute angeben.' },
  { lead: 'wie viele männer, und für welchen wert?', text: 'veale 2015 hat 15.521 männer. die länge bei erektion beruht auf 692 davon.' },
  { lead: 'verdient jemand mit?', text: 'steht neben dem text eine pumpe, eine klinik oder ein potenzmittel, lies genauer hin.' },
  { lead: 'durchschnitt oder grenze?', text: 'der durchschnitt ist die mitte, keine untergrenze. die hälfte liegt darunter.' },
  { lead: 'passt die überschrift zum text?', text: '„studie enthüllt“ steht manchmal über texten, die das selbst nicht hergeben.' },
];

export default function MythenListePage() {
  return (
    <Page>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: jsonLd({
          '@context': 'https://schema.org',
          ...webPageNode('/mythen', `${N} mythen. ${N} fakten dagegen.`, 'CollectionPage', {
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: MYTHS.length,
              itemListElement: MYTHS.map((m, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: m.myth,
                url: absoluteUrl(`/mythen/${m.slug}`),
              })),
            },
          }),
        }) }}
      />
      <PageHead
        eyebrow="mythen"
        wall="dusk"
        title={`${N} mythen. ${N} fakten dagegen.`}
        lead="tipp einen mythos an, und der fakt klebt sich drüber. dazu die zahl, die dagegensteht, und die studie dahinter mit autor, jahr und stichprobe."
      />
      <MythList items={MYTHS} />
      <Chapter eyebrow="schlagzeilen" title="fünf fragen an jede zahl.">
        <p>
          <a
            href="https://www.heute.at/s/forscher-enthullen-die-vollig-normale-penisgrosse-27389296"
            rel="noopener noreferrer nofollow"
          >
            „Forscher enthüllen die ‚völlig normale‘ Penisgröße“
          </a>
          , heute.at, 14.09.2021. im text steht: „Nichtmehr als 13,12 Zentimeter im
          erigierten Zustand sind ‚normal‘.“ bei veale et al. (bju international,
          2015, gemessen an 692 männern) ist 13,12 cm die mitte. 95 % liegen
          zwischen rund 9,9 und 16,4 cm.
        </p>
        <Points items={FRAGEN} />
      </Chapter>
      <EndLink
        line="neue mythen kommen selten, etwa einer im quartal. mit-glieder mit post bekommen sie per mail, bevor wir sie irgendwo teilen."
        href="/mit-glied"
        label="mit-glied werden"
      />
    </Page>
  );
}

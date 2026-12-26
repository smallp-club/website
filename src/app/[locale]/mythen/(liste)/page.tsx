/**
 * /mythen — Index (V2, Satzspiegel). Kein Formular, nur Textlink (entscheidungen.md #8).
 */

import { Link } from '@/i18n/navigation';
import { Hilfe } from '@/components/v2/Hilfe';
import { Chapter, EndLink, Page, PageHead, Points, type Point } from '@/components/v2/Page';
import { MythList } from '@/components/v2/MythList';
import { MYTHS, MYTH_COUNT_WORD as N } from '@/content/data/myths';
import { absoluteUrl, jsonLd, webPageNode, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/mythen',
  title: 'mythen.',
  description:
    `${N} mythen über penisgröße, ${N} fakten dagegen. jeder fakt mit studie, autor und jahr. ruhig erklärt, ohne belehrung.`,
});

/** Schlagzeilen-Check (Kethe-Freigabe 2026-11-14, docs/content/MEDIENBILD.md).
 *  heute.at-Beispiel am 14.11. im Original wörtlich geprüft (Tippfehler „Nichtmehr“ ist original). */
const FRAGEN: Point[] = [
  { lead: 'gemessen oder geschätzt?', text: 'in umfragen erzählen leute von sich. „google-daten“ sind manchmal nur zusammengesucht.' },
  { lead: 'wie viele männer waren dabei?', text: 'bei veale 2015 waren es 15.521. steif gemessen wurden davon nur 692.' },
  { lead: 'verdient jemand mit?', text: 'steht neben dem text eine pumpe, eine klinik oder ein potenzmittel, lies genauer hin.' },
  { lead: 'ist das der durchschnitt oder die grenze?', text: 'unter dem durchschnitt liegt ungefähr die hälfte. eine grenze ist er also nicht.' },
  { lead: 'passt die überschrift zum text?', text: '„studie enthüllt“ steht manchmal über texten, die viel vorsichtiger klingen.' },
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
        ziegel
        eyebrow="mythen"
        title={`${N} mythen. ${N} fakten dagegen.`}
        lead="tipp einen mythos an, und der fakt klebt sich drüber. wenn du es genauer wissen willst, steht alles dahinter, mit studie, autor und jahr."
      />
      <MythList items={MYTHS} />
      <Chapter title="fünf fragen an jede zahl." aside={<Points items={FRAGEN} />}>
        <p>
          <a
            href="https://www.heute.at/s/forscher-enthullen-die-vollig-normale-penisgrosse-27389296"
            rel="noopener noreferrer nofollow"
          >
            „Forscher enthüllen die ‚völlig normale‘ Penisgröße“
          </a>
          , heute.at, 14.09.2021. im text steht: „Nichtmehr als 13,12 Zentimeter im
          erigierten Zustand sind ‚normal‘.“ die zahl gibt es wirklich, nur
          ist sie der durchschnitt und keine grenze (veale et al., bju international, 2015, 692
          männer). rechnet man weiter, liegen 95 von 100 männern in einem bereich, der über sechs
          zentimeter breit ist. da passt eine menge normal rein.
        </p>
        <p>
          du willst nur wissen, <Link href="/normal">was normal ist</Link>? dafür gibt es eine eigene
          seite.
        </p>
        <Hilfe anlass="wenn dich das nachts nicht loslässt" jung />
      </Chapter>
      <EndLink
        line="an diese wand kommt nur, wozu es studien gibt. mitmachen kostet nichts."
        href="/mit-glied"
        label="mit-glied werden"
      />
    </Page>
  );
}

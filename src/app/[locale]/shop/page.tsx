/**
 * /shop — noch zu (V2, Satzspiegel). Kein Countdown, kein „limitiert".
 * Beitritt erlaubt (Säule 8: 48 Stunden vorher per Mail).
 */

import { Beitritt } from '@/components/v2/Beitritt';
import { Chapter, Note, Page, PageHead, Pair } from '@/components/v2/Page';
import { KarteFilm } from '@/components/v2/Karte';
import { Snapshot } from '@/components/v2/Snapshot';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/shop',
  title: 'shop.',
  description:
    'sticker und kleidung von small p club. gedruckt auf bestellung. der shop ist noch nicht offen.',
  indexable: false, // shop noch nicht offen
});

export default function ShopPage() {
  return (
    <Page>
      <PageHead
        place="holz"
        poster="act"
        eyebrow="shop"
        title="trag die haltung."
        lead="sticker und kleidung für alle, die beim längenvergleich nicht mehr mitmachen. der shop ist noch zu."
        aside={
          <Snapshot
            src="/imagery/plakat/stickerbogen.webp"
            ratio="4/5"
            tilt={-1.8}
            alt="eine hand zieht einen türkisen sticker von einem bogen. daneben stehen eine tasse und kopfhörer."
          />
        }
      />

      <Pair>
        <Chapter title="erst sticker, dann kleidung. so ist der plan.">
          <p>
            mit einem sticker hat small p club angefangen. mit dem wollen wir auch im shop anfangen.
          </p>
          <p>
            gedruckt werden soll erst, wenn du bestellst, und die druckerei verschickt direkt. so
            bleibt nichts übrig.
          </p>
          <Note>das foto oben hat eine ki gemacht. auf dem echten sticker ist ein kleines p.</Note>
        </Chapter>
        <Chapter title="wann, wissen wir noch nicht.">
          <p>sobald der shop offen ist, siehst du es hier.</p>
        </Chapter>
      </Pair>

      <Chapter
        title="die karte gibt es schon."
        aside={
          <KarteFilm alt="eine mit-glied-karte im hochformat. auf dem plakat steht „mit-glied. auch ohne-glied.“, darauf kleben der clubname schiefer-schwengel und „seit 24. juni 2026“, oben steht @smallp.club." />
        }
      >
        <p>
          jedes mit-glied hat seine eigene karte: als bild, als video und in a6 zum ausdrucken. bis
          der shop öffnet, ist sie das einzige, was man in der hand halten kann.
        </p>
      </Chapter>

      <Beitritt lead="dabei sein geht auch ohne sticker. heute schon, und es kostet nichts." />
    </Page>
  );
}

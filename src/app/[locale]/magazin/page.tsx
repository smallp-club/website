/**
 * /magazin — V2, Satzspiegel. Drei Ideen für Essays, ohne Termin, kein Formular.
 * Arbeitstitel sind Vorschläge (lene.md §13.8), Kevin schreibt die Essays.
 */

import { EndLink, Note, Page, PageHead, Wide } from '@/components/v2/Page';
import { Snapshot } from '@/components/v2/Snapshot';
import styles from './magazin.module.css';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/magazin',
  title: 'magazin.',
  description:
    'essays über männlichkeit, scham und das ständige vergleichen. kultur, psychologie, persönliches. selten, aber dann ganz.',
  indexable: false, // dünn, bis das erste essay steht
});

const ESSAYS = [
  {
    track: 'kulturkritik',
    title: 'das lineal im kopf',
    teaser:
      'woher das maß kommt, mit dem männer sich vergleichen. aus filmen, aus witzen, aus der kamera, selten aus dem echten leben.',
    img: 'kino',
    tilt: -1.2,
    motif:
      'ein kinosaal von hinten, drei reihen hinterköpfe, die leinwand nur als helles rechteck.',
    ratio: '3/2',
  },
  {
    track: 'psychologie',
    title: 'zuschauer im eigenen bett',
    teaser:
      'männer, die sich um das aussehen ihres penis sorgen, beobachten sich beim sex öfter selbst. was die forschung über dieses zuschauen weiß, und was nicht.',
    source: 'Wyatt & de Jong, Archives of Sexual Behavior, 2020, n=858',
    img: 'bettkante',
    tilt: 0.9,
    motif:
      'zwei tassen auf einem weißen nachttisch, daneben ein bett mit zurückgeschlagener decke, niemand im bild.',
    ratio: '3/2',
  },
  {
    track: 'persönlich',
    title: 'die erste umkleide',
    teaser:
      'über den tag, an dem das vergleichen anfängt, und die jahre, in denen keiner darüber spricht.',
    img: 'schwimmbad',
    tilt: -0.7,
    motif:
      'eine helle umkleide im schwimmbad, gerade ist keiner da. an den haken hängen eine tasche, ein kapuzenpulli und ein türkises handtuch.',
    ratio: '3/2',
  },
] as const;

export default function MagazinPage() {
  return (
    <Page>
      <PageHead
        eyebrow="magazin"
        place="leine"
        title="lange texte. selten, aber dann ganz."
        lead="über penisse und was das vergleichen mit uns macht. noch ist keiner fertig. das hier sind drei ideen."
      />

      <Wide label="ideen für essays">
        <ul className={styles.grid} role="list">
          {ESSAYS.map((e) => (
            <li key={e.title} className={styles.card}>
              <Snapshot
                src={`/imagery/plakat/${e.img}.webp`}
                ratio={e.ratio}
                tilt={e.tilt}
                alt={e.motif}
                sizes="(max-width: 760px) 92vw, 50vw"
              />
              <p className={styles.meta}>{e.track}</p>
              <h2 className={styles.title}>{e.title}</h2>
              <p className={styles.teaser}>{e.teaser}</p>
              {'source' in e && <p className={styles.source}>{e.source}</p>}
            </li>
          ))}
        </ul>
        <Note>
          wann der erste text erscheint, wissen wir noch nicht. bis dahin können sich die titel
          ändern. die fotos hat eine ki gemacht.
        </Note>
      </Wide>

      <EndLink
        line="was du heute schon lesen kannst: die mythen, mit allen studien dahinter."
        href="/mythen"
        label="zu den mythen"
      />
    </Page>
  );
}

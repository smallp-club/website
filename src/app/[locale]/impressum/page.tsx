import { Chapter, Nachschlagen, Note, Page, PageHead } from '@/components/v2/Page';

import styles from './page.module.css';
import { pageMetadata } from '@/lib/seo';
import { Mail } from '@/components/v2/Mail';

export const metadata = pageMetadata({
  path: '/impressum',
  title: 'impressum.',
  description: 'impressum von small p club: wer verantwortlich ist und wie du uns erreichst.',
});

const KAPITEL = [
  { id: 'anbieter', label: 'diensteanbieter' },
  { id: 'inhalte', label: 'inhalte und links' },
  { id: 'urheberrecht', label: 'urheberrecht' },
];

/**
 * /impressum (V2, Plakat-Sprache).
 * Wer verantwortlich ist, steht zuerst. Haftungsausschluss und Schlichtung fehlen mit
 * Absicht: Beides gehört nicht hierher (Prüfung vom 25.12.2026).
 */
export default function ImpressumPage() {
  return (
    <Page>
      <PageHead eyebrow="angaben gemäß § 5 ddg" title="impressum" place="kork" />

      <Nachschlagen items={KAPITEL}>
        <Chapter id="anbieter" title="diensteanbieter">
          <p className={styles.addressBlock}>
            {`Kethe Theermann
Flughafenstraße 87
44309 Dortmund
Deutschland`}
          </p>
          <p>
            <strong>Kontakt</strong>
            <br />
            <Mail an="hello" />
          </p>
          <p>
            <strong>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</strong>
            <br />
            Kethe Theermann, Anschrift wie oben
          </p>
          <Note>stand: 25. dezember 2026</Note>
        </Chapter>

        <Chapter id="inhalte" title="inhalte und links">
          <p>
            Für unsere eigenen Texte sind wir verantwortlich. Berichte und Kommentare schreiben
            Mit-glieder. Hältst du einen Text oder einen Link für rechtswidrig, schreib uns:{' '}
            <Mail an="hello" />.
          </p>
        </Chapter>

        <Chapter id="urheberrecht" title="urheberrecht">
          <p>
            Unsere eigenen Texte, Bilder und der Code sind urheberrechtlich geschützt. Berichte und
            Kommentare gehören denen, die sie geschrieben haben. Zitieren und verlinken darfst du im
            Rahmen des Gesetzes, ohne zu fragen. Willst du mehr verwenden, schreib uns.
          </p>
        </Chapter>
      </Nachschlagen>
    </Page>
  );
}

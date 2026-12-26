import { Chapter, Nachschlagen, Note, Page, PageHead, pageStyles } from '@/components/v2/Page';

import styles from './page.module.css';
import { pageMetadata } from '@/lib/seo';
import { Mail } from '@/components/v2/Mail';
import { MELDUNG_PER_MAIL } from '@/content/macher';

export const metadata = pageMetadata({
  path: '/impressum',
  title: 'impressum.',
  description: 'impressum von small p club: wer verantwortlich ist und wie du uns erreichst.',
});

const KAPITEL = [
  { id: 'inhalte', label: 'inhalte und links' },
  { id: 'meldungen', label: 'meldungen' },
  { id: 'urheberrecht', label: 'urheberrecht' },
  { id: 'anbieter', label: 'anbieter und anschrift' },
];

/**
 * /impressum (V2, Plakat-Sprache).
 * Name und Anschrift stehen ganz unten. Weil § 5 DDG verlangt, dass man sie
 * leicht erkennt, nennt die Sprungliste oben sie beim Namen. Haftungsausschluss und Schlichtung
 * fehlen mit Absicht: Beides gehört nicht hierher (Prüfung vom 25.12.2026).
 */
export default function ImpressumPage() {
  return (
    <Page>
      <PageHead eyebrow="angaben gemäß § 5 ddg" title="impressum" place="kork" />

      <Nachschlagen items={KAPITEL}>
        <Chapter id="inhalte" title="inhalte und links">
          <p>
            Für unsere eigenen Texte sind wir verantwortlich. Berichte und Kommentare schreiben
            Mit-glieder. Hältst du einen Text oder einen Link für rechtswidrig, schreib uns:{' '}
            <Mail an="hello" />.
          </p>
        </Chapter>

        <Chapter id="meldungen" title="meldungen">
          <p>
            Zentrale Kontaktstelle für Behörden und für alle, die den Club nutzen (Art. 11 und 12
            der Verordnung (EU) 2022/2065): <Mail an="hello" />, auf Deutsch oder Englisch.
          </p>
          <p>
            Hältst du einen Bericht oder Kommentar für rechtswidrig, melde ihn direkt darunter oder
            per Mail. Schreib uns den Clubnamen, das Datum und warum.
          </p>
          {MELDUNG_PER_MAIL && (
            <p>
              Willst du eine Antwort, melde ihn per Mail. Dann bestätigen wir den Eingang und sagen dir,
              was wir entschieden haben und was du dagegen tun kannst.
            </p>
          )}
          <p>
            Was hier nicht erscheint und wie du einer Entscheidung widersprichst, steht in den{' '}
            <a href="/hausregeln" className={pageStyles.link}>
              Hausregeln
            </a>
            .
          </p>
        </Chapter>

        <Chapter id="urheberrecht" title="urheberrecht">
          <p>
            Unsere eigenen Texte, Bilder und der Code sind urheberrechtlich geschützt. Berichte und
            Kommentare gehören denen, die sie geschrieben haben. Zitieren und verlinken darfst du im
            Rahmen des Gesetzes, ohne zu fragen. Willst du mehr verwenden, schreib uns.
          </p>
        </Chapter>

        <Chapter id="anbieter" title="anbieter und anschrift">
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
          <Note>stand: 26. dezember 2026</Note>
        </Chapter>
      </Nachschlagen>
    </Page>
  );
}

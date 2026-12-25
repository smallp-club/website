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
  { id: 'streitschlichtung', label: 'streitschlichtung' },
  { id: 'inhalte', label: 'haftung für inhalte' },
  { id: 'links', label: 'haftung für links' },
  { id: 'urheberrecht', label: 'urheberrecht' },
];

/**
 * /impressum (V2, Plakat-Sprache).
 * Rechtstext: Wortlaut unverändert, nur Layout und Reihenfolge sind neu:
 * Wer verantwortlich ist, steht zuerst.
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

        <Chapter id="streitschlichtung" title="streitschlichtung">
          <p>
            Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
            Verbraucherschlichtungsstelle teilzunehmen.
          </p>
        </Chapter>

        <Chapter id="inhalte" title="haftung für inhalte">
          <p>
            Wir prüfen die Inhalte sorgfältig. Trotzdem können wir für Richtigkeit, Vollständigkeit
            und Aktualität keine Gewähr übernehmen. Für eigene Inhalte sind wir nach den allgemeinen
            Gesetzen verantwortlich. Nach Art. 8 DSA sind wir nicht allgemein verpflichtet, fremde
            Informationen zu überwachen, die wir übermitteln oder speichern.
          </p>
          <p>
            Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den
            allgemeinen Gesetzen bleiben hiervon unberührt. Wenn dir etwas auffällt, schreib uns:
            <Mail an="hello" />. Wir entfernen entsprechende Inhalte umgehend, wenn nötig.
          </p>
        </Chapter>

        <Chapter id="links" title="haftung für links">
          <p>
            Unser Angebot enthält Links zu externen Websites Dritter. Auf deren Inhalte haben wir
            keinen Einfluss. Wir prüfen verlinkte Seiten zum Zeitpunkt der Verlinkung auf mögliche
            Rechtsverstöße. Eine permanente inhaltliche Kontrolle ist ohne konkrete Anhaltspunkte
            nicht zumutbar. Bei Bekanntwerden von Rechtsverletzungen entfernen wir solche Links
            umgehend.
          </p>
        </Chapter>

        <Chapter id="urheberrecht" title="urheberrecht">
          <p>
            Texte, Bilder, Code auf dieser Site stehen unter unserem Urheberrecht. Wenn du was
            nutzen willst (Zitate, Verlinkungen, Verwendung), schreib uns kurz: <Mail an="hello" />.
            Wir sind nicht streng, aber wir wollen wissen, wo unsere Inhalte landen.
          </p>
          <p>
            Open-Source-Anteile des Codes (sofern später unter MIT veröffentlicht) sind davon
            ausgenommen und dürfen gemäß ihrer jeweiligen Lizenz genutzt werden.
          </p>
        </Chapter>
      </Nachschlagen>
    </Page>
  );
}

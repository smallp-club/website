import { Chapter, Page, PageHead, Pair, pageStyles } from '@/components/v2/Page';

import { ClearSiteDataButton } from './ClearSiteDataButton';
import styles from './page.module.css';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/privacy/anonym-bleiben',
  title: 'anonym bleiben.',
  description:
    'wie du small p club mit weniger spuren liest: privates fenster, verlauf löschen, kein konto nötig. vier wege, keine paranoia.',
});

/**
 * /privacy/anonym-bleiben (V2, Plakat-Sprache).
 * Ein-Klick-Löschen plus vier Wege, vom einfachsten zum gründlichsten.
 */
export default function AnonymBleibenPage() {
  return (
    <Page>
      <PageHead
        eyebrow="privatsphäre"
        title="anonym bleiben"
        lead="du kannst alles öffentliche lesen, ohne dich anzumelden. wir messen nicht, was du dir ansiehst."
        place="riffelglas"
      />

      <Pair>
        <Chapter title="ein-klick löschen">
          <p>
            mit einem klick löschst du, was unsere seite in diesem browser abgelegt hat: cookies,
            anmeldung, zwischenspeicher. rufst du die seite danach wieder auf, setzt cloudflare sein
            cookie zum schutz vor bots neu.
          </p>
          <div className={styles.buttonRow}>
            <ClearSiteDataButton />
          </div>
          <p>
            was der button nicht kann: deinen browser-verlauf löschen. dafür siehst du unten die
            anleitung.
          </p>
        </Chapter>

        <Chapter title="oder erst gar keine spuren.">
          <p>
            vielleicht teilst du dir den rechner, oder dein browser synchronisiert sich über ein
            konto. dann helfen die vier wege hier drunter. mehr brauchst du nicht.
          </p>
          <p>das ist nicht paranoid. das ist deine entscheidung.</p>
        </Chapter>
      </Pair>

      <Pair>
        <Chapter title="inkognito-mode">
          <p>
            im privaten fenster merkt sich dein browser keinen verlauf. cookies löscht er, sobald du
            alle privaten fenster schließt. dein internetanbieter oder das netz deiner firma kann
            den aufruf trotzdem sehen.
          </p>
          <p className={styles.detail}>
            Tastenkürzel: <code>Cmd+Shift+N</code> (Mac) oder <code>Strg+Shift+N</code> (Windows) in
            Chrome, Edge, Brave.
            <br />
            Safari: <code>Cmd+Shift+N</code>. Firefox: <code>Cmd+Shift+P</code>.
          </p>
        </Chapter>

        <Chapter title="browser-verlauf löschen">
          <p>
            du kannst die smallp-einträge gezielt aus dem verlauf entfernen, ohne den ganzen verlauf
            zu löschen.
          </p>
          <p className={styles.detail}>
            Chrome / Edge / Brave: <code>Cmd+Y</code> oder <code>Strg+H</code> → in der Suche
            „smallp.club" → markieren → löschen.
            <br />
            Safari: Menü „Verlauf" → „Verlauf einblenden" → „smallp" suchen → löschen.
            <br />
            Firefox: <code>Cmd+Shift+H</code> oder <code>Strg+Shift+H</code> → „smallp" suchen →
            löschen.
          </p>
        </Chapter>
      </Pair>

      <Pair>
        <Chapter title="anderer browser">
          <p>
            chrome mit google-konto, safari mit icloud, edge mit microsoft-konto. diese landen oft
            in deinem profil. ein zweitbrowser (firefox, brave, tor) ohne sync hat das problem
            nicht.
          </p>
        </Chapter>

        <Chapter title="tor-browser">
          <p>
            der tor-browser verbirgt deine ip-adresse vor den seiten, die du besuchst. dein
            internetanbieter sieht, dass du tor nutzt, aber nicht, welche seite du aufrufst. ob
            unsere seite über tor ohne hürden lädt, haben wir nicht getestet. es kann sein, dass
            vorher eine sicherheitsprüfung erscheint.
          </p>
          <p className={styles.detail}>
            <a href="https://www.torproject.org" className={pageStyles.link}>
              torproject.org
            </a>{' '}
            herunterladen, installieren, smallp.club aufrufen.
          </p>
        </Chapter>
      </Pair>
    </Page>
  );
}

import { Chapter, EndLink, Page, PageHead, Pair, Points, pageStyles } from '@/components/v2/Page';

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
        <Chapter id="privat" title="im privaten fenster lesen">
          <p>
            im privaten fenster merkt sich dein browser keinen verlauf. cookies löscht er, sobald du
            alle privaten fenster schließt. dein internetanbieter oder das netz deiner firma kann
            den aufruf trotzdem sehen.
          </p>
          <Points
            items={[
              {
                lead: 'iphone, safari:',
                text: 'tipp auf die drei punkte, dann auf „Neuer privater Tab“. bis ios 17: tipp auf die tabs-taste und wisch zu den privaten tabs.',
              },
              {
                lead: 'android, chrome:',
                text: 'tipp auf die drei punkte, dann auf den eintrag mit „Inkognito“.',
              },
              {
                lead: 'rechner:',
                text: (
                  <>
                    <code>Cmd+Shift+N</code> am mac, <code>Strg+Shift+N</code> unter windows. in
                    firefox mit <code>P</code> statt <code>N</code>.
                  </>
                ),
              },
            ]}
          />
        </Chapter>

        <Chapter id="verlauf" title="uns aus dem verlauf löschen">
          <p>
            du kannst smallp.club einzeln aus dem verlauf nehmen. der rest bleibt stehen, und keiner
            wundert sich über einen leeren verlauf. mach danach auch den tab zu.
          </p>
          <Points
            items={[
              {
                lead: 'iphone, safari:',
                text: 'öffne die startseite von safari und tipp auf die uhr. dann auf die drei punkte und „Websites auswählen“. wähl smallp.club aus und tipp auf den papierkorb.',
              },
              {
                lead: 'ipad, safari:',
                text: 'öffne die seitenleiste und tipp auf „Verlauf“. über die drei punkte löschst du ihn für einen zeitraum. dort ist dann alles weg, auch andere seiten.',
              },
              {
                lead: 'android, chrome:',
                text: 'tipp auf die drei punkte, dann auf „Verlauf“. tipp neben jedem eintrag von uns auf „Entfernen“. ist chrome mit deinem google-konto abgeglichen, verschwinden die einträge auch auf deinen anderen geräten.',
              },
              {
                lead: 'rechner:',
                text: (
                  <>
                    <code>Cmd+Y</code> am mac, <code>Strg+H</code> unter windows. in firefox{' '}
                    <code>Cmd+Shift+H</code> oder <code>Strg+Shift+H</code>. in safari im menü
                    „Verlauf“ auf „Verlauf einblenden“. such nach smallp und lösch die einträge.
                  </>
                ),
              },
            ]}
          />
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

      <EndLink
        line="alles eingestellt? dann lies in ruhe weiter."
        href="/normal"
        label="bin ich normal?"
        oder={{ text: 'oder schau dir an,', href: '/mythen', label: 'welche mythen nicht stimmen' }}
      />
    </Page>
  );
}

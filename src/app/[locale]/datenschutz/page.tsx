import { Chapter, Nachschlagen, Page, PageHead, SubHead, pageStyles } from '@/components/v2/Page';

import styles from './page.module.css';
import { pageMetadata } from '@/lib/seo';
import { Mail } from '@/components/v2/Mail';

export const metadata = pageMetadata({
  path: '/datenschutz',
  title: 'datenschutz.',
  description:
    'wie wir mit deinen daten umgehen: kein tracking, keine werbung, die datenbank in frankfurt. ehrlich aufgeschrieben, nach dsgvo.',
});

const KAPITEL = [
  { id: 'nicht-tun', label: 'was wir nicht tun' },
  { id: 'verantwortlich', label: 'wer ist verantwortlich' },
  { id: 'speichern', label: 'was wir wo speichern' },
  { id: 'rechte', label: 'was du tun kannst' },
  { id: 'cookies', label: 'cookies auf dieser seite' },
  { id: 'beschwerde', label: 'wenn du dich beschweren willst' },
  { id: 'aenderungen', label: 'stand und änderungen' },
];

export default function DatenschutzPage() {
  return (
    <Page>
      <PageHead eyebrow="stand: 25. dezember 2026" title="datenschutz" place="rollladen" />

      <Nachschlagen items={KAPITEL}>
        <Chapter id="nicht-tun" title="was wir nicht tun">
          <p className={styles.brandBlock}>
            {`auf dieser seite messen und tracken wir euch nicht.
wir verkaufen eure daten nicht.

kein google. nicht analytics, nicht ads, nicht fonts zur laufzeit.
kein meta. nicht ads, nicht pixel, nicht insights.
kein tiktok, kein linkedin, kein youtube-embed, kein vimeo-embed.
keine cookies für werbung oder statistik. welche es gibt, steht unten.`}
          </p>
          <p>
            das ist kein versehen. das ist absicht. das ist der grund, warum wir das hier so bauen.
          </p>
        </Chapter>

        <Chapter id="verantwortlich" title="wer ist verantwortlich">
          <p>verantwortlicher im sinne der dsgvo ist:</p>
          <p>
            Kethe Theermann
            <br />
            Anschrift wie im{' '}
            <a href="/impressum" className={pageStyles.link}>
              impressum
            </a>
            <br />
            <Mail an="hello" />
          </p>
          <p>einen datenschutzbeauftragten haben wir nicht.</p>
        </Chapter>

        <Chapter id="speichern" title="was wir wo speichern">
          <p>
            deine mail-adresse, deine berichte, kommentare und reaktionen liegen in einer datenbank
            in frankfurt. einige unserer anbieter sind us-firmen. vercel, cloudflare und github
            geben an, nach dem eu-us data privacy framework (dpf) zertifiziert zu sein. was wer
            sieht, steht hier.
          </p>

          <SubHead>hosting + edge</SubHead>

          <div className={styles.provider}>
            <p className={styles.providerName}>
              Vercel Inc. (San Francisco, USA, Region Frankfurt, DPF)
            </p>
            <p className={styles.providerDetail}>
              Was: stellt die Site bereit und sieht deine IP-Adresse, wenn du die Seite aufrufst.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Eine feste Frist für die Speicherung nennt Vercel in seiner
              Datenschutzerklärung nicht.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG + Art. 6 Abs. 1 lit. f DSGVO.
            </p>
            <p className={styles.providerDetail}>
              <a href="https://vercel.com/legal/privacy-policy" className={pageStyles.link}>
                vercel.com/legal/privacy-policy
              </a>
            </p>
          </div>

          <div className={styles.provider}>
            <p className={styles.providerName}>Cloudflare Inc. (San Francisco, USA, DPF)</p>
            <p className={styles.providerDetail}>
              Was: DNS, DDoS-Schutz, Bot-Filterung. Sieht deine IP-Adresse und arbeitet mit
              Standorten weltweit.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Eine feste Frist für die Speicherung nennt Cloudflare in seiner
              Datenschutzerklärung nicht.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Sicherheit der Site).
            </p>
            <p className={styles.providerDetail}>
              <a href="https://cloudflare.com/privacypolicy" className={pageStyles.link}>
                cloudflare.com/privacypolicy
              </a>
            </p>
          </div>

          <div className={styles.provider}>
            <p className={styles.providerName}>GitHub Inc. (Microsoft, San Francisco, USA, DPF)</p>
            <p className={styles.providerDetail}>
              Was: lagert unseren Code. Sieht keine Besucher-Daten.
            </p>
            <p className={styles.providerDetail}>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.</p>
            <p className={styles.providerDetail}>
              <a
                href="https://docs.github.com/en/site-policy/privacy-policies"
                className={pageStyles.link}
              >
                docs.github.com/en/site-policy/privacy-policies
              </a>
            </p>
          </div>

          <SubHead>datenbank</SubHead>

          <div className={styles.provider}>
            <p className={styles.providerName}>Supabase Inc. (US-Mutter, EU-Region Frankfurt)</p>
            <p className={styles.providerDetail}>
              Was: speichert deine Mail-Adresse, deinen Clubnamen (den ausgedachten Namen, den du
              bei uns trägst), den Tag deines Beitritts, ob du den Newsletter willst, deine
              Berichte, Kommentare und Reaktionen und deine Altersgruppe, falls du sie bei einem
              Bericht angibst.
            </p>
            <p className={styles.providerDetail}>
              Reagierst du auf einen Bericht, sehen andere Mit-glieder nur, dass jemand reagiert
              hat. Das gilt auch für die Person, die den Bericht geschrieben hat. Unter Kommentaren
              steht dein Clubname.
            </p>
            <p className={styles.providerDetail}>
              Meldest du einen Bericht, speichern wir deine Begründung, falls du eine schreibst, und
              einen Prüfwert deiner IP-Adresse, nicht die Adresse selbst.
            </p>
            <p className={styles.providerDetail}>
              Sperren wir ein Konto, löschen wir es. Damit die Sperre hält, bleiben ein Prüfwert der
              Mail-Adresse oder der IP-Adresse und der Grund. In unserem Protokoll steht die
              Kontonummer. Sperren wir wegen eines Berichts, bleiben auch dieser Bericht und der
              Clubname. Schon erschienene Berichte bleiben mit dem Clubnamen stehen.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: bis du dein Konto löschst. Was danach bleibt, steht unter „löschung“.
            </p>
            <p className={styles.providerDetail}>Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.</p>
            <p className={styles.providerDetail}>
              <a href="https://supabase.com/privacy" className={pageStyles.link}>
                supabase.com/privacy
              </a>
            </p>
          </div>

          <div className={styles.provider}>
            <p className={styles.providerName}>Upstash Inc. (US-Mutter, EU-Region Frankfurt)</p>
            <p className={styles.providerDetail}>
              Was: Rate-Limiting gegen Spam und Brute-Force. Speichert zum Zählen deine IP-Adresse,
              einen Prüfwert deiner Mail-Adresse oder deine Kontonummer.
            </p>
            <p className={styles.providerDetail}>Wie lange: bis zu rund 48 Stunden.</p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Sicherheit).
            </p>
            <p className={styles.providerDetail}>
              Außerdem liegt dort beim Anmelden der Clubname, den du gewürfelt hast, damit ihn dir
              niemand wegnimmt. Daneben steht eine Zufallsnummer, die sonst nur dein Browser kennt,
              nicht deine Mail-Adresse. Meldest du dich in diesem Browser an, löschen wir beides
              gleich danach, sonst ist es nach 70 Minuten weg. Nimmst du drinnen einen anderen
              Namen, liegt er dort höchstens 30 Sekunden neben deiner Kontonummer. Rechtsgrundlage:
              Art. 6 Abs. 1 lit. b DSGVO (deine Anmeldung).
            </p>
            <p className={styles.providerDetail}>
              <a href="https://upstash.com/trust/privacy.pdf" className={pageStyles.link}>
                upstash.com/trust/privacy.pdf
              </a>
            </p>
          </div>

          <SubHead>mail</SubHead>

          <div className={styles.provider}>
            <p className={styles.providerName}>
              ALL-INKL.COM / Neue Medien Münnich (Friedersdorf, Deutschland)
            </p>
            <p className={styles.providerDetail}>
              Was: betreibt unseren Mail-Server. Verschickt Login-Magic-Links über
              <Mail an="mit-glied" /> und nimmt Antworten an hello@ entgegen.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Mails, die du uns schreibst, löschen wir spätestens nach zwölf Monaten.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Mitgliedschafts-Auth) + Art. 6 Abs. 1
              lit. f DSGVO (Kontakt).
            </p>
            <p className={styles.providerDetail}>
              <a href="https://all-inkl.com/datenschutz/" className={pageStyles.link}>
                all-inkl.com/datenschutz
              </a>
            </p>
          </div>

          <div className={styles.provider}>
            <p className={styles.providerName}>Sendinblue SAS / Brevo (Paris, Frankreich)</p>
            <p className={styles.providerDetail}>
              Was: verschickt unseren Newsletter, aber nur wenn du beim Mit-Glied-Werden die
              Newsletter-Option ausdrücklich angehakt hast.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: bis zu deiner Abmeldung. Abbestellen kannst du im mit-glied-bereich oder
              per Mail an uns.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO (Einwilligung).
            </p>
            <p className={styles.providerDetail}>
              <a href="https://brevo.com/legal/privacypolicy/" className={pageStyles.link}>
                brevo.com/legal/privacypolicy
              </a>
            </p>
          </div>

          <SubHead>zugang</SubHead>

          <div className={styles.provider}>
            <p className={styles.providerName}>
              Supabase Auth (Teil von Supabase, EU-Region Frankfurt)
            </p>
            <p className={styles.providerDetail}>
              Was: setzt Login-Sessions als httpOnly-Cookies. Verwaltet die Magic-Link-Tokens und
              die Refresh-Logik. Die eigentliche Mail-Zustellung läuft über all-inkl SMTP (siehe
              Mail-Block).
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Login-Cookie bis zu 400 Tage oder bis du dich ausloggst. Der Link in der
              Mail gilt nur kurz und nur einmal.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: § 25 Abs. 2 TDDDG + Art. 6 Abs. 1 lit. b DSGVO.
            </p>
          </div>

          <div className={styles.provider}>
            <p className={styles.providerName}>Cloudflare Turnstile (Cloudflare Inc., DPF)</p>
            <p className={styles.providerDetail}>
              Was: Bot-Schutz vor dem Login-Formular. Datenschutzfreundliche Alternative zu
              reCAPTCHA: kein Verhaltens-Tracking, kein Cookie zur Wiedererkennung über Sessions
              hinweg.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Token-Validierung passiert in Sekunden, danach wird nichts dauerhaft
              gespeichert.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Sicherheit der Auth-Route gegen
              Bot-Spam).
            </p>
            <p className={styles.providerDetail}>
              <a href="https://cloudflare.com/privacypolicy" className={pageStyles.link}>
                cloudflare.com/privacypolicy
              </a>
            </p>
          </div>

          <SubHead>schriften</SubHead>

          <p>
            Chillax Variable: selbst gehostet, kein externer Call.
            <br />
            Inter: via next/font beim Build heruntergeladen, kein Runtime-Call an Google.
          </p>
          <p>
            wenn du die site lädst, wird keine einzige schrift von einem externen server geladen.
            alle fonts liegen auf unserem hosting.
          </p>

          <SubHead>was wir bewusst nicht nutzen</SubHead>

          <ul className={styles.list}>
            <li>Kein Google Analytics, Google Ads, Google Fonts zur Laufzeit</li>
            <li>Kein Meta (Facebook, Instagram), TikTok, LinkedIn, Pinterest, Snap</li>
            <li>Kein YouTube-Embed, kein Vimeo-Embed (Videos liegen direkt auf unserem Hosting)</li>
            <li>Kein Affiliate-Tracking, keine Werbung</li>
            <li>
              Keine Web-Analytics-Tools (kein Plausible, kein Umami, kein Posthog). wir messen euch
              absichtlich nicht
            </li>
            <li>Keine Heatmaps, kein Session-Replay</li>
            <li>Keine A/B-Tests, die euer Verhalten tracken</li>
          </ul>
        </Chapter>

        <Chapter id="rechte" title="was du tun kannst">
          <p>du hast nach dsgvo folgende rechte:</p>

          <SubHead>auskunft (Art. 15)</SubHead>
          <p>
            du willst wissen, was wir über dich gespeichert haben? schreib uns: <Mail an="hello" />.
            wir antworten innerhalb eines monats, so will es das gesetz.
          </p>

          <SubHead>löschung (Art. 17)</SubHead>
          <p>du willst alles weg? zwei wege:</p>
          <ul className={styles.list}>
            <li>
              mit-glied: anmelden, dann im mit-glied-bereich auf „konto löschen“. das gilt sofort.
            </li>
            <li>
              newsletter: im mit-glied-bereich abbestellen oder schreib uns, <Mail an="hello" />.
            </li>
          </ul>
          <p>
            wir löschen dein konto, deine mail, deine kommentare und reaktionen und alle berichte,
            die nicht erschienen sind. erschienene berichte bleiben, dein name darunter wird
            geändert. soll ein bericht auch weg, schreib uns, bevor du dein konto löschst. meldungen
            zu berichten und sperren bleiben gespeichert. was dabei bleibt, steht oben unter
            „datenbank“.
          </p>

          <SubHead>berichtigung (Art. 16)</SubHead>
          <p>daten falsch? schreib uns. wir korrigieren.</p>

          <SubHead>einschränkung der verarbeitung (Art. 18)</SubHead>
          <p>
            du willst, dass wir mit deinen daten erstmal nichts mehr tun, ohne sie zu löschen?
            schreib uns.
          </p>

          <SubHead>datenübertragbarkeit (Art. 20)</SubHead>
          <p>du willst deine daten als datei? wir schicken sie als json. schreib uns.</p>

          <SubHead>widerspruch (Art. 21)</SubHead>
          <p>
            du widersprichst der verarbeitung deiner daten basierend auf berechtigtem interesse?
            schreib uns mit begründung. wir prüfen.
          </p>

          <SubHead>widerruf der einwilligung (Art. 7 Abs. 3)</SubHead>
          <p>
            du hast in den newsletter eingewilligt und willst zurück? bestell ihn im
            mit-glied-bereich ab oder schreib uns.
          </p>
        </Chapter>

        <Chapter id="cookies" title="cookies auf dieser seite">
          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="cookie-tabelle, seitlich scrollbar"
          >
            <table className={styles.cookieTable}>
              <caption>
                Übersicht der Cookies auf dieser Seite. Keines davon dient Werbung oder Statistik.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Cookie</th>
                  <th scope="col">Zweck</th>
                  <th scope="col">Dauer</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <code>cf_clearance</code>
                  </td>
                  <td>Cloudflare, Schutz vor Bots. Kommt schon beim ersten Besuch.</td>
                  <td>bis zu 1 Jahr</td>
                </tr>
                <tr>
                  <td>
                    <code>sb-…-auth-token</code>
                  </td>
                  <td>deine Anmeldung</td>
                  <td>bis zu 400 Tage oder bis du dich ausloggst</td>
                </tr>
                <tr>
                  <td>
                    <code>sb-…-auth-token-code-verifier</code>
                  </td>
                  <td>gehört zu dem Link, den du angefordert hast</td>
                  <td>bis du dich anmeldest, sonst bis zu 400 Tage</td>
                </tr>
                <tr>
                  <td>
                    <code>spc_login_pending</code>
                  </td>
                  <td>merkt, dass dieser Browser einen Link angefordert hat</td>
                  <td>1 Stunde</td>
                </tr>
                <tr>
                  <td>
                    <code>spc_clubname</code>
                  </td>
                  <td>hält den Clubnamen für dich frei, den du gewürfelt hast</td>
                  <td>bis du dich anmeldest, höchstens 70 Minuten</td>
                </tr>
                <tr>
                  <td>
                    <code>spc_admin_aal2_until</code>
                  </td>
                  <td>nur für uns, wenn wir Berichte prüfen</td>
                  <td>1 Jahr</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>keine tracking-cookies, keine marketing-cookies.</p>
          <p>einen cookie-banner haben wir nicht.</p>
        </Chapter>

        <Chapter id="beschwerde" title="wenn du dich beschweren willst">
          <p>du hast das recht, dich bei der aufsichtsbehörde zu beschweren.</p>
          <p>zuständig für uns:</p>
          <p>
            Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen (LDI NRW)
            <br />
            Kavalleriestr. 2-4, 40213 Düsseldorf
            <br />
            Tel. 0211 / 38424-0
            <br />
            <Mail an="poststelle" bei="ldi.nrw.de" />
            <br />
            <a href="https://ldi.nrw.de" className={pageStyles.link}>
              ldi.nrw.de
            </a>
          </p>
          <p>wir hoffen aber, du schreibst uns vorher. vielleicht ist es schneller geklärt.</p>
        </Chapter>

        <Chapter id="aenderungen" title="stand und änderungen">
          <p>auf welchem stand diese datenschutzerklärung ist, steht ganz oben.</p>
          <p>
            wenn wir was ändern, aktualisieren wir das datum oben und die geänderte sektion. größere
            änderungen (z.b. neue dienstleister, neue datenkategorien) erwähnen wir im nächsten
            newsletter.
          </p>
        </Chapter>
      </Nachschlagen>
    </Page>
  );
}

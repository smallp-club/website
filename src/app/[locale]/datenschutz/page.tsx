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
  { id: 'cookies', label: 'cookies und browserspeicher' },
  { id: 'beschwerde', label: 'wenn du dich beschweren willst' },
  { id: 'aenderungen', label: 'stand und änderungen' },
];

export default function DatenschutzPage() {
  return (
    <Page>
      <PageHead eyebrow="stand: 26. dezember 2026" title="datenschutz" place="rollladen" />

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
            in frankfurt. einige unserer anbieter sitzen außerhalb der eu. vercel, cloudflare und
            upstash geben an, nach dem eu-us data privacy framework (dpf) zertifiziert zu sein. die
            eu-kommission hält den schutz bei zertifizierten firmen für ausreichend.
          </p>
          <p>
            supabase sitzt in singapur und hat eine schwesterfirma in den usa. aus beiden ländern
            kann in einzelfällen jemand zugreifen, etwa bei einer störung. dafür gelten die
            standardvertragsklauseln der eu. du findest sie im{' '}
            <a
              href="https://supabase.com/legal/customer-resources/data-processing-addendum"
              className={pageStyles.link}
            >
              vertrag mit supabase
            </a>
            .
          </p>
          <p>
            du musst uns nichts geben. zum lesen brauchst du kein konto. für ein konto brauchen wir
            deine mail-adresse, sonst kommt der link nicht an. die altersgruppe ist freiwillig. was
            wer sieht, steht hier.
          </p>

          <SubHead>hosting + edge</SubHead>

          <div className={styles.provider}>
            <p className={styles.providerName}>
              Vercel Inc. (San Francisco, USA, Region Frankfurt, DPF)
            </p>
            <p className={styles.providerDetail}>
              Was: stellt die Site bereit. Dabei läuft alles durch, was dein Browser schickt:
              IP-Adresse, aufgerufene Seite, Zeitpunkt, Browser und alles, was du in ein Formular
              schreibst.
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
              Was: steht zwischen dir und unserer Site. Alles, was dein Browser schickt oder lädt,
              läuft hier durch, auch Anmeldung und Berichte. Cloudflare wehrt Angriffe ab und prüft
              mit einem kleinen Skript, ob ein Mensch oder ein Programm die Seite aufruft. Das
              Ergebnis steht im Cookie cf_clearance.
            </p>
            <p className={styles.providerDetail}>
              Lädt eine Seite nicht, kann dein Browser den Fehler an Cloudflare melden. Die
              Anweisung dafür merkt er sich sieben Tage. Cloudflare arbeitet mit Standorten
              weltweit.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Eine feste Frist für die Speicherung nennt Cloudflare in seiner
              Datenschutzerklärung nicht.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Sicherheit der Site). Für das Cookie: §
              25 Abs. 2 Nr. 2 TDDDG.
            </p>
            <p className={styles.providerDetail}>
              <a href="https://cloudflare.com/privacypolicy" className={pageStyles.link}>
                cloudflare.com/privacypolicy
              </a>
            </p>
          </div>

          <SubHead>datenbank</SubHead>

          <div className={styles.provider}>
            <p className={styles.providerName}>
              Supabase Pte. Ltd. (Singapur), Datenbank in Frankfurt
            </p>
            <p className={styles.providerDetail}>
              Was: speichert deine Mail-Adresse, deinen Clubnamen (den ausgedachten Namen, den du
              bei uns trägst), den Tag deines Beitritts, ob du den Newsletter willst, deine
              Berichte, Kommentare und Reaktionen und deine Altersgruppe, falls du sie bei einem
              Bericht angibst.
            </p>
            <p className={styles.providerDetail}>
              Forderst du einen Link an, speichern wir deine Mail-Adresse sofort, auch wenn du den
              Link nie öffnest. Willst du sie dann weghaben, schreib uns.
            </p>
            <p className={styles.providerDetail}>
              Berichte, Kommentare und Reaktionen können etwas über deine Gesundheit oder dein
              Sexualleben verraten. Deshalb fragen wir dich vorher ausdrücklich und speichern, wann du
              welchem Text zugestimmt hast. Bei Berichten fragen wir jedes Mal, bei Kommentaren und
              Reaktionen einmal vor dem ersten. Mitmachen kannst du damit ab 16.
            </p>
            <p className={styles.providerDetail}>
              Hast du auf einen Bericht reagiert, sehen andere Mit-glieder nur, dass jemand reagiert
              hat. Das gilt auch für die Person, die den Bericht geschrieben hat. Unter Kommentaren
              steht dein Clubname.
            </p>
            <p className={styles.providerDetail}>
              Schickst du einen Bericht oder Kommentar ab, sucht zuerst ein Programm nach bestimmten
              Wörtern und Mustern, zum Beispiel nach Beleidigungen, Drohungen, Kontaktdaten oder
              Hinweisen auf Suizid oder sexuelle Gewalt. Manche Texte lehnt es sofort ab, die
              speichern wir nicht. Bei anderen speichert es einen Vermerk, damit wir genauer
              hinschauen.
            </p>
            <p className={styles.providerDetail}>
              Aus Berichten bilden wir außerdem Prüfwerte, um doppelte Texte zu erkennen. Erscheinen
              kann ein Text nur, wenn wir ihn gelesen und freigegeben haben.
            </p>
            <p className={styles.providerDetail}>
              Meldest du einen Bericht, speichern wir deine Begründung, falls du eine schreibst, und
              einen Prüfwert deiner IP-Adresse, nicht die Adresse selbst. Meldest du einen
              Kommentar, speichern wir die Begründung und den Zeitpunkt, aber nicht, dass die
              Meldung von dir kommt. Damit niemand massenhaft meldet, zählen wir bis zu rund 48
              Stunden, wie oft dein Konto Kommentare gemeldet hat, nicht welche.
            </p>
            <p className={styles.providerDetail}>
              Lehnen wir einen Bericht oder Kommentar ab oder nehmen ihn wieder herunter, steht der
              Grund in unserem Protokoll. Du siehst ihn auch selbst, an deinem Text. Im Protokoll
              bleibt er, auch wenn du den Text oder dein Konto löschst.
            </p>
            <p className={styles.providerDetail}>
              Sperren wir ein Konto, löschen wir es. Den Grund schicken wir dir per Mail. Damit die Sperre hält, bleiben ein Prüfwert der
              Mail-Adresse oder der IP-Adresse und der Grund. In unserem Protokoll steht die
              Kontonummer. Sperren wir wegen eines Berichts, bleiben auch dieser Bericht und der
              Clubname. Alle anderen Berichte löschen wir mit.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: bis du es löschst oder zurückziehst, sonst bis du dein Konto löschst. Was
              danach bleiben kann, steht unter „löschung“.
            </p>
            <p className={styles.providerDetail}>
              Vor Änderungen an der Datenbank ziehen wir eine verschlüsselte Sicherungskopie. Sie
              liegt nur bei uns. Hast du etwas gelöscht, kann es darin noch bis zu 60 Tage stehen,
              dann löschen wir die Kopie.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Für dein Konto Art. 6 Abs. 1 lit. b DSGVO. Für Berichte, Kommentare und
              Reaktionen deine Einwilligung, Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a DSGVO.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage für Meldungen, Sperren und Protokoll: Art. 6 Abs. 1 lit. f DSGVO.
              Unser Interesse: Niemand soll hier andere beleidigen, bedrohen oder bloßstellen, und
              wir wollen unsere Entscheidungen später erklären können. Eine feste Frist haben wir
              dafür noch nicht. Wir behalten die Daten, solange wir sie dafür brauchen.
            </p>
            <p className={styles.providerDetail}>
              <a href="https://supabase.com/privacy" className={pageStyles.link}>
                supabase.com/privacy
              </a>
            </p>
          </div>

          <div className={styles.provider}>
            <p className={styles.providerName}>Upstash Inc. (USA, EU-Region Frankfurt, DPF)</p>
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
              Was: betreibt unseren Mail-Server. Verschickt Login-Magic-Links über{' '}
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
              Was: verschickt unseren Newsletter, aber nur, wenn du ihn beim Mit-Glied-Werden
              oder später im Konto bestellst.
            </p>
            <p className={styles.providerDetail}>
              Über Brevo bekommen wir auch selbst eine Mail, wenn es etwas zu lesen oder zu prüfen
              gibt. Darin steht nur, wie viele Berichte, Kommentare oder Meldungen es sind, nie was
              darin steht und nie von wem. Nur wenn das Programm einen Hinweis auf Suizid findet,
              kommt die Mail sofort, höchstens drei in der Stunde, und am Betreff sehen wir, dass es
              eilt. Auch dann liest nicht immer gleich jemand mit.
            </p>
            <p className={styles.providerDetail}>
              Sperren wir dein Konto, bekommst du über Brevo eine Mail mit dem Grund.
            </p>
            <p className={styles.providerDetail}>
              Den Newsletter gibt es ab 16 Jahren. Wer jünger ist, bräuchte dafür die Zustimmung der
              Eltern (Art. 8 DSGVO). Erfahren wir, dass jemand jünger ist, melden wir die Adresse
              ab. Lesen darf hier jeder, egal wie alt. Beim Konto fragen wir nicht nach dem Alter, erst
              vor einem Bericht, Kommentar oder einer Reaktion.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: beim Newsletter bis zu deiner Abmeldung. Abbestellen kannst du im mit-glied-bereich oder
              per Mail an uns.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Für den Newsletter Art. 6 Abs. 1 lit. a DSGVO (Einwilligung). Für die
              Mails an uns Art. 6 Abs. 1 lit. f DSGVO. Unser Interesse: nichts Dringendes übersehen.
              Für die Mail nach einer Sperre auch lit. f. Unser Interesse: Du sollst den Grund kennen
              und widersprechen können.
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
              Was: prüft beim Anmelden und beim Melden eines Berichts, ob ein Mensch oder ein
              Programm das Formular abschickt. Es lädt erst, wenn du das Formular benutzt.
              Cloudflare bekommt dabei deine IP-Adresse und technische Merkmale deines Browsers.
              Nach eigener Angabe nutzt Cloudflare diese Daten auch, um die Bot-Erkennung zu
              verbessern, und ist dafür selbst verantwortlich.
            </p>
            <p className={styles.providerDetail}>
              Wie lange: Turnstile legt den Eintrag cf.turnstile.u in deinem Browser ab. Er bleibt,
              bis du ihn löschst. Für die übrigen Daten nennt Cloudflare keine feste Frist.
            </p>
            <p className={styles.providerDetail}>
              Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz der Formulare vor Missbrauch). Für
              den Eintrag im Browser: § 25 Abs. 2 Nr. 2 TDDDG.
            </p>
            <p className={styles.providerDetail}>
              <a
                href="https://www.cloudflare.com/turnstile-privacy-policy/"
                className={pageStyles.link}
              >
                cloudflare.com/turnstile-privacy-policy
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
          <div className={styles.kasten}>
            <h3>dein recht auf widerspruch (Art. 21 DSGVO)</h3>
            <p>
              bei manchen daten stützen wir uns auf ein berechtigtes interesse (Art. 6 Abs. 1 lit. f
              DSGVO). dem kannst du jederzeit widersprechen, wenn es dafür gründe aus deiner
              persönlichen situation gibt. dann hören wir damit auf. ausnahme: wir haben zwingende
              gründe, die schwerer wiegen, oder brauchen die daten für einen rechtsstreit.
            </p>
            <p>
              gegen werbung kannst du jederzeit ohne grund widersprechen. für beides genügt eine
              mail an <Mail an="hello" />.
            </p>
          </div>

          <p>außerdem hast du nach dsgvo diese rechte:</p>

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
            wir löschen dein konto, deine mail, deine kommentare und reaktionen und deine berichte.
            stehen welche unter „stimmen“, fragen wir dich vorher, ob sie mitgelöscht werden oder
            unter geändertem namen stehen bleiben. bleiben sie, bleiben auch die altersgruppe, falls du
            sie angegeben hast, und der zeitpunkt deiner zustimmung dazu gespeichert. gespeichert
            bleiben auch sperren, unser protokoll und meldungen zu berichten, die es noch gibt. was dabei bleibt, steht oben unter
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

          <SubHead>zustimmung zurücknehmen (Art. 7 Abs. 3)</SubHead>
          <p>
            du kannst jede zustimmung jederzeit zurücknehmen. was bis dahin passiert ist, bleibt
            erlaubt.
          </p>
          <ul className={styles.list}>
            <li>newsletter: bestell ihn im mit-glied-bereich ab oder schreib uns.</li>
            <li>
              bericht: öffne ihn im mit-glied-bereich unter „berichte“ und drück auf „bericht
              zurückziehen“. dann ist er sofort gelöscht. mach das, bevor du dein konto löschst, oder
              lass ihn dabei mitlöschen. danach können wir nicht mehr sehen, welcher bericht von dir
              war.
            </li>
            <li>
              kommentare und reaktionen: drück im mit-glied-bereich in der übersicht unter „konto“ auf
              „alle löschen, zustimmung zurücknehmen“. einen einzelnen kommentar löschst du direkt unter dem bericht, eine reaktion tippst du
              nochmal an. steht der bericht nicht mehr da, schreib uns.
            </li>
          </ul>
        </Chapter>

        <Chapter id="cookies" title="cookies und browserspeicher">
          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="tabelle der cookies und einträge im browser, seitlich scrollbar"
          >
            <table className={styles.cookieTable}>
              <caption>
                Alles, was diese Seite in deinem Browser ablegt. Nichts davon dient Werbung oder
                Statistik.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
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
                <tr>
                  <td>
                    <code>cf.turnstile.u</code>
                  </td>
                  <td>Bot-Schutz am Formular. Kein Cookie, liegt im Browserspeicher.</td>
                  <td>bis du ihn löschst</td>
                </tr>
                <tr>
                  <td>
                    <code>smallp-abriss</code>
                  </td>
                  <td>
                    merkt sich, dass die Bewegung auf der Startseite schon lief. Kein Cookie, liegt
                    im Browserspeicher.
                  </td>
                  <td>bis du den Tab schließt</td>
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
            wenn wir was ändern, aktualisieren wir das datum oben und die geänderte sektion. braucht
            eine änderung deine zustimmung, fragen wir dich vorher.
          </p>
        </Chapter>
      </Nachschlagen>
    </Page>
  );
}

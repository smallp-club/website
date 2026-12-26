import { Chapter, EndLink, Page, PageHead, Pair, Points, pageStyles } from '@/components/v2/Page';

import styles from './page.module.css';
import { ORG_ID, jsonLd, webPageNode, pageMetadata } from '@/lib/seo';
import { HilfeBeimSchreiben } from '@/components/v2/Hilfe';
import { Mail } from '@/components/v2/Mail';
import { MACHER } from '@/content/macher';

export const metadata = pageMetadata({
  path: '/kontakt',
  title: 'kontakt.',
  description:
    'schreib uns an hello@smallp.club. kein formular, kein ticket-system. am anderen ende sitzt ein mensch.',
});

/**
 * /kontakt (V2, Plakat-Sprache).
 * Die Mail-Adresse liegt auf dem Papierbogen im Kopf. Kein Formular, nur mailto.
 */
export default function KontaktPage() {
  return (
    <Page>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            ...webPageNode('/kontakt', 'kontakt.', 'ContactPage', { about: { '@id': ORG_ID } }),
          }),
        }}
      />
      <PageHead
        eyebrow="service"
        title="kontakt"
        lead={`schreib uns. ja, auch über penisse. am anderen ende sitzt ein mensch, clubname ${MACHER}, kein bot.`}
        place="briefkasten"
      >
        <a href="mailto:hello@smallp.club" className={styles.mailto}>
          <Mail an="hello" />
        </a>
        <p className={styles.sheetNote}>
          für alles: einen mythos vorschlagen, als organisation mitmachen, daten löschen lassen,
          einfach hallo sagen.
        </p>
        <p className={styles.sheetNote}>
          geht es dir gerade schlecht? <a href="#hilfe">hier ist schneller jemand da.</a>
        </p>
      </PageHead>

      <Pair>
        <Chapter title="wie schnell wir antworten">
          <p>
            jede mail liest {MACHER} selbst. das kann dauern, eine feste zeit können wir dir nicht
            nennen. geht es um datenschutz oder sicherheit, schreib das in den betreff, dann fällt es
            auf.
          </p>
          <HilfeBeimSchreiben id="hilfe" />
        </Chapter>
        <div>
          <Chapter title="was wir nicht haben">
            <Points
              items={[
                {
                  lead: 'kein kontaktformular.',
                  text: 'das wäre noch ein dienst, der deine daten weiterleitet. brauchen wir nicht, eine mail tut’s auch.',
                },
                {
                  lead: 'keine telefonnummer.',
                  text: 'wir telefonieren nicht. mail funktioniert besser und ist nachlesbar.',
                },
                {
                  lead: 'keine social-media-dms.',
                  text: 'wenn du uns dort findest: schreib uns trotzdem per mail. dms gehen bei uns gern mal unter.',
                },
              ]}
            />
          </Chapter>
          <Chapter title="für sicherheitsforscher">
            <p>
              du hast eine schwachstelle gefunden? schreib uns über die{' '}
              <a href="/.well-known/security.txt" className={pageStyles.link}>
                security.txt
              </a>{' '}
              oder direkt an <Mail an="secure" />. das landet im selben postfach.
            </p>
          </Chapter>
        </div>
      </Pair>

      <EndLink
        line="du arbeitest in einer schule, praxis oder beratung?"
        href="/partner"
        label="für organisationen"
        oder={{ text: 'oder brauchst du gerade selbst jemanden?', href: '/hilfe', label: 'zur hilfe' }}
      />
    </Page>
  );
}

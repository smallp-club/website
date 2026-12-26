import { Nummern } from '@/components/v2/Hilfe';
import { Chapter, EndLink, Page, PageHead, Pair, pageStyles } from '@/components/v2/Page';
import { Link } from '@/i18n/navigation';
import { jsonLd, pageMetadata, webPageNode } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/hilfe',
  title: 'hilfe.',
  description:
    'jetzt mit jemandem reden: telefonseelsorge und nummer gegen kummer, anonym und kostenlos. dazu mail und chat.',
});

/**
 * /hilfe: für jemanden, der jetzt reden muss. Die Nummern stehen auf dem Zettel im Kopf,
 * am Handy ohne Scrollen. Bewusst ohne 3D-Ort und ohne Bewegung: Hier soll nichts laden
 * und nichts zum Spielen einladen. Wir beraten nicht, wir nennen nur, wer da ist.
 */
export default function HilfePage() {
  return (
    <Page>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            ...webPageNode('/hilfe', 'hilfe.'),
          }),
        }}
      />
      <PageHead
        eyebrow="hilfe"
        title="red mit jemandem."
        lead="dir geht es nicht gut? ruf an."
        size="klein"
      >
        <Nummern />
      </PageHead>

      <Pair>
        <Chapter title="und was sag ich da?">
          <p>
            es muss nicht erst ganz schlimm sein. sag einfach: „ich weiß nicht, wie ich anfangen
            soll.“ das reicht, dann fragen sie nach. die anrufe kosten nichts.
          </p>
          <p>
            wir selbst sind ein club und keine beratung. bei uns ist nicht immer jemand da, bei der
            telefonseelsorge schon.
          </p>
        </Chapter>
        <Chapter title="es geht um jemand anderen?">
          <p>
            sagt jemand, dass er nicht mehr leben will, nimm das ernst. hör zu und red es nicht
            klein. ist er gerade in gefahr, ruf die <a href="tel:112">112</a>.
          </p>
          <p>
            bei der telefonseelsorge kannst du auch anrufen, wenn du dir sorgen um jemanden machst.
            auf ihrer seite steht,{' '}
            <a
              href="https://www.telefonseelsorge.de/sorgen-themen/suizidpraevention/"
              className={pageStyles.link}
            >
              was du tun kannst, wenn jemand an suizid denkt
            </a>
            .
          </p>
          <p>
            macht sich jemand wegen seiner größe fertig?{' '}
            <Link href="/normal#fuer-andere" className={pageStyles.link}>
              so fängst du das gespräch an
            </Link>
            .
          </p>
        </Chapter>
      </Pair>

      <Pair>
        <Chapter title="lieber schreiben?">
          <p>
            bist du unter 25? der chat von{' '}
            <a href="https://krisenchat.de" className={pageStyles.link}>
              krisenchat.de
            </a>{' '}
            ist kostenlos und rund um die uhr offen.
          </p>
          <p>
            in jedem alter kannst du der telefonseelsorge schreiben:{' '}
            <a href="https://online.telefonseelsorge.de" className={pageStyles.link}>
              online.telefonseelsorge.de
            </a>
            . auf eine mail antworten sie meist innerhalb von drei tagen. chatten geht dort nicht
            sofort, du buchst vorher einen termin.
          </p>
          <p>
            deinen namen musst du der telefonseelsorge nicht sagen. eine mail-adresse brauchst du
            trotzdem.
          </p>
        </Chapter>
        <Chapter title="soll es niemand sehen?">
          <p>
            auf der telefonrechnung taucht die telefonseelsorge bei den meisten anbietern nicht auf.
            in deiner anrufliste steht der anruf aber. den eintrag kannst du löschen.
          </p>
          <p>
            wie du seiten aus dem verlauf löschst, steht unter{' '}
            <Link href="/privacy/anonym-bleiben#verlauf" className={pageStyles.link}>
              anonym bleiben
            </Link>
            . das gilt auch für die seiten, auf denen du schreibst.
          </p>
          <p>
            liest jemand in deinem postfach mit? dann leg dir vorher eine eigene mail-adresse an und
            öffne sie nur im privaten fenster.
          </p>
        </Chapter>
      </Pair>

      <EndLink
        line="dich beschäftigt vor allem deine größe?"
        href="/normal"
        label="bin ich normal?"
        oder={{ text: 'oder hast du eine frage an uns?', href: '/kontakt', label: 'zum kontakt' }}
      />
    </Page>
  );
}

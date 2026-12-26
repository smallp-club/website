/**
 * /partner — V2, Satzspiegel. Kein Beitrittsweg (entscheidungen.md #8).
 * Zuerst die fünf Fragen, die eine Praxis oder Schule stellt, bevor sie uns auslegt (WEB-16).
 */

import { Link } from '@/i18n/navigation';
import { LinkButton } from '@/components/primitives/LinkButton';
import { Chapter, Note, Page, PageHead, Pair, pageStyles } from '@/components/v2/Page';
import { Snapshot } from '@/components/v2/Snapshot';
import { pageMetadata } from '@/lib/seo';
import { Mail } from '@/components/v2/Mail';
import { BINDEGLIED, MACHER, STAMMGLIED } from '@/content/macher';

export const metadata = pageMetadata({
  path: '/partner',
  title: 'für organisationen.',
  description:
    'für praxen, schulen, beratung und jungenarbeit: wer hinter dem small p club steht, was geprüft ist und wie ihr mitmacht. geld nehmen wir keins.',
  indexable: false, // dünn, bis es partner gibt
});

export default function PartnerPage() {
  return (
    <Page>
      <PageHead
        place="rahmen"
        eyebrow="für organisationen"
        title="wer die haltung teilt, gehört dazu."
        lead="ihr arbeitet mit jungen und männern, in der praxis, in der beratung, in der schule oder in der gruppe? dann ist hier platz für euch. wir sind noch klein und fangen gerade an."
        action={
          <LinkButton href="mailto:hello@smallp.club" variant="accent">
            mail schreiben
          </LinkButton>
        }
      />

      <Pair>
        <Chapter title="wer steckt dahinter, und wer zahlt das?">
          <p>
            drei freunde. die seite hat {MACHER} gebaut, designer aus dem ruhrgebiet. {BINDEGLIED}{' '}
            und {STAMMGLIED} helfen mit. das sind clubnamen, im club hat jeder einen. wer
            verantwortlich ist, steht mit name und anschrift im{' '}
            <Link href="/impressum" className={pageStyles.link}>
              impressum
            </Link>
            .
          </p>
          <p>
            was die seite kostet, zahlt {MACHER} im moment aus eigener tasche. irgendwann sollen
            sticker und kleidung das tragen. werbung gibt es hier nicht, und spenden nehmen wir
            keine an.
          </p>
        </Chapter>
        <Chapter title="hat das jemand vom fach geprüft?">
          <p>
            nein, bisher noch niemand. bei den zahlen steht, aus welcher studie sie kommen, damit
            ihr selbst nachlesen könnt. findet ihr einen fehler, schreibt uns bitte.
          </p>
        </Chapter>
      </Pair>

      <Pair>
        <Chapter title="für wen ist das?">
          <p>
            für männer und jungen, die sich vergleichen, und für alle, die ihnen nahestehen. lesen
            darf hier jeder, in jedem alter und ohne anmeldung.
          </p>
          <p>
            die zahlen zur größe gelten für erwachsene. für jüngere gibt es einen{' '}
            <Link href="/normal#unter-18" className={pageStyles.link}>
              eigenen abschnitt
            </Link>
            .
          </p>
        </Chapter>
        <Chapter title="und wenn es jemandem richtig schlecht geht?">
          <p>
            wir sind keine beratung und keine praxis, und bei uns ist nicht immer jemand da. deshalb
            steht bei „bin ich normal?“, bei den mythen und bei kontakt die telefonseelsorge, für
            jüngere auch die nummer gegen kummer. alle nummern auf einen blick gibt es unter{' '}
            <Link href="/hilfe" className={pageStyles.link}>
              hilfe
            </Link>
            .
          </p>
        </Chapter>
      </Pair>

      <Chapter
        title="was können wir auslegen?"
        aside={
          <Snapshot
            src="/imagery/normal/wartezimmer.webp"
            ratio="3/2"
            tilt={-1}
            alt="ein helles wartezimmer: jacken an runden haken, darunter eine bank mit einem türkisen kissen."
          />
        }
      >
        <p>
          noch nichts. flyer fürs wartezimmer sind geplant, ein datum gibt es noch nicht. wollt ihr
          welche haben, schreibt uns gern jetzt schon. bis dahin könnt ihr die seite{' '}
          <Link href="/normal" className={pageStyles.link}>
            bin ich normal?
          </Link>{' '}
          weitergeben.
        </p>
      </Chapter>

      <Chapter
        title="noch klebt hier niemand. ihr wärt die ersten."
        aside={
          <Snapshot
            src="/imagery/plakat/stuhlkreis.webp"
            ratio="3/2"
            tilt={1.2}
            alt="leere stühle im kreis in einem hellen gruppenraum, alle weiß bis auf einen türkisen. hinten räumt ein mann tassen ab."
          />
        }
      >
        <p>
          wer zusagt, hängt hier und auf der startseite, mit logo und einem satz zur eigenen arbeit.
        </p>
        <Note>die beiden fotos hier hat eine ki gemacht.</Note>
      </Chapter>

      <Pair>
        <Chapter title="zwei sätze per mail reichen.">
          <p>
            schreib uns, wer ihr seid und woran ihr arbeitet. die mail landet direkt bei {MACHER},
            ein formular gibt es dafür nicht. <Mail an="hello" />
          </p>
        </Chapter>
        <Chapter title="kein sponsoring, kein co-branding.">
          <p>
            geld nehmen wir dafür keins. pharmafirmen und anbieter von vergrößerung bleiben draußen,
            egal in welcher form.
          </p>
        </Chapter>
      </Pair>
    </Page>
  );
}

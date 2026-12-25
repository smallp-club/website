/**
 * /partner — V2, Satzspiegel. Kein Beitrittsweg (entscheidungen.md #8).
 */

import { LinkButton } from '@/components/primitives/LinkButton';
import { Chapter, Page, PageHead, Pair } from '@/components/v2/Page';
import { Snapshot } from '@/components/v2/Snapshot';
import { pageMetadata } from '@/lib/seo';
import { Mail } from '@/components/v2/Mail';

export const metadata = pageMetadata({
  path: '/partner',
  title: 'für organisationen.',
  description:
    'für jungenarbeit, männerarbeit, beratung und bildung: beim small p club mitkleben. eine mail reicht, geld nehmen wir keins.',
  indexable: false, // dünn, bis es partner gibt
});

export default function PartnerPage() {
  return (
    <Page>
      <PageHead
        place="rahmen"
        eyebrow="für organisationen"
        title="wer die haltung teilt, gehört dazu."
        lead="ihr arbeitet seit jahren mit jungen und männern, in der beratung, in der bildung oder in der gruppe? dann ist hier platz für euch. wir sind noch klein und fangen gerade an."
        action={
          <LinkButton href="mailto:hello@smallp.club" variant="accent">
            mail schreiben
          </LinkButton>
        }
      />

      <Chapter
        title="noch klebt hier niemand. ihr wärt die ersten."
        aside={
          <Snapshot
            src="/imagery/plakat/gruppenraum.webp"
            ratio="3/2"
            tilt={1.2}
            alt="stühle im kreis in einem gruppenraum, auf einem flipchart steht noch ein halber satz, ein mann räumt tassen ab."
          />
        }
      >
        <p>
          wer zusagt, hängt hier und auf der startseite, mit logo und einem satz zur eigenen arbeit.
        </p>
      </Chapter>

      <Pair>
        <Chapter title="zwei sätze per mail reichen.">
          <p>
            schreib uns, wer ihr seid und woran ihr arbeitet. die mail landet direkt bei kethe, ein
            formular gibt es dafür nicht. <Mail an="hello" />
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

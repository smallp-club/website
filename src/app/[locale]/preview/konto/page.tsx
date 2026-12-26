import { Page, PageHead } from '@/components/v2/Page';
import { KontoChapter } from '../../mit-glied/eingang/KontoChapter';
import type { RuecknahmeState } from '../../mit-glied/eingang/konto-types';

export const metadata = {
  title: 'konto (Preview)',
  robots: { index: false, follow: false },
};

async function ohneWirkung() {
  'use server';
}

async function bleibtDa(): Promise<RuecknahmeState> {
  'use server';
  return { status: 'idle' };
}

/** Kapitel „konto“ ohne Login, mit Musterdaten. Kein Knopf ändert etwas. */
export default function PreviewKonto() {
  return (
    <Page>
      <PageHead eyebrow="vorschau" title="eingang." size="klein" />
      <KontoChapter
        pseudonym="schiefer-schwengel"
        joinedDate="24. juni 2026"
        newsletterOptIn
        newsletterAction={ohneWirkung}
        zustimmung={{ seit: '26. dezember 2026', anzahl: 3, action: bleibtDa }}
      />
    </Page>
  );
}

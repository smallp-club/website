import { Page, PageHead } from '@/components/v2/Page';
import { KontoChapter } from '../../mit-glied/eingang/KontoChapter';

export const metadata = {
  title: 'konto (Preview)',
  robots: { index: false, follow: false },
};

async function ohneWirkung() {
  'use server';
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
      />
    </Page>
  );
}

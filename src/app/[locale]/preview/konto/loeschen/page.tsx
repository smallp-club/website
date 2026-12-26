import { LoeschenContent } from '../../../mit-glied/loeschen/LoeschenContent';

export const metadata = {
  title: 'konto löschen (Preview)',
  robots: { index: false, follow: false },
};

async function ohneWirkung() {
  'use server';
}

/** Löschseite ohne Login, mit Musterdaten. Der Knopf löscht hier nichts. */
export default function PreviewLoeschen() {
  return (
    <LoeschenContent
      pseudonym="schiefer-schwengel"
      exPseudonym="alter-schwengel"
      erschienene={['In der Umkleide hab ich mich jahrelang weggedreht. Heute nicht mehr.']}
      action={ohneWirkung}
    />
  );
}

/**
 * /mit-glied/loeschen — Account-Löschung mit Klick-Bestätigung.
 *
 * Auth-gated. Zeigt einmal ruhig was passiert, ein-Klick-Bestätigung,
 * danach unwiderruflich. Brand-Voice (MEMBER_CONCEPT.md §6):
 * „diesen account löschen. sofort, ohne nachfrage." — die „nachfrage"
 * meint kein Bestätigungs-Modal mit „bist du dir sicher?", sondern
 * einen klaren Button auf einer ehrlichen Erklärungs-Page.
 *
 * V2: Wand-Kopf (compact), Erklärung und Formular auf dem Papierbogen.
 */

import { requireMember } from '@/lib/members/auth';
import { makeExPseudonym } from '@/lib/members/pseudonym';
import { deleteAccountAction } from '../eingang/actions';
import { LoeschenContent } from './LoeschenContent';

export const metadata = {
  title: 'konto löschen.',
  description: 'unwiderruflich, ohne nachfrage.',
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoeschenPage({ searchParams }: PageProps) {
  const { profile } = await requireMember();
  const { error } = await searchParams;

  return (
    <LoeschenContent
      pseudonym={profile.pseudonym}
      exPseudonym={makeExPseudonym(profile.pseudonym)}
      error={error}
      action={deleteAccountAction}
    />
  );
}

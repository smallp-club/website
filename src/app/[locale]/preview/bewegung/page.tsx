import { redirect } from '@/i18n/navigation';

/** Drei Bewegungs-Richtungen für die Innenseiten, je eine eigene Mechanik. */
export default async function Preview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: '/preview/bewegung/ueberkleben', locale });
}

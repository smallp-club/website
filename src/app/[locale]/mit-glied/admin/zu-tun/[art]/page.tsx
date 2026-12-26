/**
 * /mit-glied/admin/zu-tun/[art]: Weiche hinter dem zweiten Faktor. Der Zettel in der Übersicht
 * kennt nur Art und Anzahl. Erst nach dem Code steht fest, zu welchem Bericht es geht.
 */

import { redirect } from 'next/navigation';
import { loadZiel } from '@/lib/members/aufgaben';
import { requireAdminWithMfa } from '@/lib/members/auth';

export const metadata = { title: 'admin · zu tun.', robots: { index: false, follow: false } };

export default async function ZuTunPage({ params }: { params: Promise<{ art: string }> }) {
  const { art } = await params;
  await requireAdminWithMfa(`/mit-glied/admin/zu-tun/${art}`);
  redirect(await loadZiel(art));
}

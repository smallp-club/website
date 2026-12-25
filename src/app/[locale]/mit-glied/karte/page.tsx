/**
 * /mit-glied/karte — die mit-glied-karte als digitales Artefakt.
 *
 * V2: Titel am Kühlschrank (Magnete, die Karte gehört ja dahin), darunter die Karte als
 * geklebtes Plakat auf der Nachtwand, Druck-Aktion und drei Zettel „wohin damit“.
 * Print-CSS hidet alles außer der Karte, Karte und @page bleiben unverändert.
 */

import { requireMember } from '@/lib/members/auth';
import { ShellWrap } from '../_components/MemberShell';
import { MemberPage } from '../_components/MemberPage';
import { KarteContent } from './KarteContent';

export const metadata = {
  title: 'mit-glied-karte.',
  description: 'deine karte. ein druck, ein moment haltung.',
  robots: { index: false, follow: false },
};

const BERLIN_DATE = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

export default async function KartePage() {
  const session = await requireMember();
  const { profile } = session;
  const joinedDate = BERLIN_DATE.format(new Date(profile.created_at));

  return (
    <ShellWrap session={session} pageLabel="karte">
      <MemberPage>
        <KarteContent pseudonym={profile.pseudonym} joinedDate={joinedDate} />
      </MemberPage>
    </ShellWrap>
  );
}

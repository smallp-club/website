import { notFound } from 'next/navigation';
import { requireMember } from '@/lib/members/auth';
import { canEngage, engageAllowedAt, loadEcho, loadResonance } from '@/lib/members/resonance';
import { loadGrund, loadOwnStory } from '@/lib/members/stories';
import { zustimmungAmKonto } from '@/lib/members/zustimmung';
import { ShellWrap } from '../../_components/MemberShell';
import { MemberPage } from '../../_components/MemberPage';
import { BerichtContent } from './BerichtContent';

export const metadata = {
  title: 'dein bericht.',
  description: 'ein bericht von dir.',
  robots: { index: false, follow: false },
};

/** Ein eigener Bericht. Fremde und falsche Adressen sehen gleich aus: gibt es nicht. */
export default async function ErfahrungDetailPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const session = await requireMember();
  const { uuid } = await params;
  const story = await loadOwnStory(session.user.id, uuid);
  if (!story) notFound();

  const [echo, resonance] =
    story.status === 'approved'
      ? await Promise.all([loadEcho(session, [story.id]), loadResonance(session, [story.id])])
      : [{}, {}];
  const grund = await loadGrund(story);

  return (
    <ShellWrap session={session} pageLabel="bericht">
      <MemberPage>
        <BerichtContent
          story={story}
          echo={echo[story.id]}
          grund={grund}
          resonance={resonance[story.id]}
          lockedUntil={canEngage(session) ? null : engageAllowedAt(session).toISOString()}
          zugestimmt={zustimmungAmKonto(session.user.app_metadata) !== null}
        />
      </MemberPage>
    </ShellWrap>
  );
}

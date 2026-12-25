import { requireMember } from '@/lib/members/auth';
import { Chapter, Note, PageHead } from '@/components/v2/Page';
import { ShellWrap } from '../_components/MemberShell';
import { MemberPage } from '../_components/MemberPage';

export const metadata = {
  title: 'werkstatt.',
  description: 'neue texte, bevor sie öffentlich sind.',
  robots: { index: false, follow: false },
};

export default async function WerkstattPage() {
  const session = await requireMember();
  return (
    <ShellWrap session={session} pageLabel="werkstatt">
      <MemberPage>
        <PageHead
          eyebrow="werkstatt"
          size="klein"
          title="noch nicht fertig."
          lead="hier liegen texte, an denen wir noch sitzen. mit den stellen, an denen wir selbst zweifeln."
        />

        <Chapter>
          <Note>gerade liegt hier nichts, kein mythos und kein langer text.</Note>
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

import { requireMember } from '@/lib/members/auth';
import { Chapter, Note, PageHead } from '@/components/v2/Page';
import { ShellWrap } from '../_components/MemberShell';
import { MemberPage } from '../_components/MemberPage';

export const metadata = {
  title: 'post.',
  description: 'newsletter-archiv. alles, was wir je geschickt haben.',
  robots: { index: false, follow: false },
};

export default async function PostPage() {
  const session = await requireMember();
  return (
    <ShellWrap session={session} pageLabel="post">
      <MemberPage>
        <PageHead
          eyebrow="post"
          size="klein"
          title="unsere post an euch."
          lead="jeder newsletter zum nachlesen, auch für alle, die später kommen."
        />

        <Chapter>
          <Note>bisher haben wir keinen newsletter verschickt. darum ist es hier noch leer.</Note>
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

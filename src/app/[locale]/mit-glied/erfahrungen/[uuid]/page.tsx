import Link from 'next/link';
import { requireMember } from '@/lib/members/auth';
import { Chapter, PageHead, pageStyles } from '@/components/v2/Page';
import { ShellWrap } from '../../_components/MemberShell';
import { MemberPage } from '../../_components/MemberPage';

export const metadata = {
  title: 'erfahrungsbericht.',
  description: 'ein bericht von dir.',
  robots: { index: false, follow: false },
};

export default async function ErfahrungDetailPage() {
  const session = await requireMember();
  return (
    <ShellWrap session={session} pageLabel="bericht">
      <MemberPage>
        <PageHead
          eyebrow="ein bericht"
          size="klein"
          title="dein bericht."
          lead="diese seite ist noch nicht fertig. dein text ist gespeichert, du kannst ihn hier nur noch nicht lesen. erscheint er, steht er unter stimmen und jeder kann ihn lesen."
        />

        <Chapter eyebrow="satzanfang">
          <p>hier steht der satzanfang, den du gewählt hast.</p>
        </Chapter>

        <Chapter eyebrow="dein text" sunken>
          <p>und hier, was du weitergeschrieben hast.</p>
        </Chapter>

        <Chapter eyebrow="weiter">
          <p>
            <Link href="/mit-glied/erfahrungen" className={pageStyles.link}>
              zurück zu allen berichten →
            </Link>
          </p>
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

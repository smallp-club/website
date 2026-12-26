/**
 * /mit-glied/admin/inbox/[uuid]/sperren — das Konto hinter einem Bericht sperren, mit
 * `?kommentar=` das hinter einem Kommentar darunter. Eigene Seite, weil sich nichts zurückholen
 * lässt: Was weg ist und was die Person erfährt, steht vor dem Knopf und nicht hinter einem
 * Aufklapper. Verlangt einen frischen 2FA-Code (MEMBER_SECURITY §7).
 */

import { notFound, redirect } from 'next/navigation';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { LinkButton } from '@/components/primitives/LinkButton';
import { Chapter, PageHead } from '@/components/v2/Page';
import { Clubname } from '@/components/v2/Clubname';
import { fehlerKurz } from '@/lib/fehler';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { MemberPage } from '../../../../_components/MemberPage';
import { ShellWrap } from '../../../../_components/MemberShell';
import { FEHLER, sperrenZiel, SPERRGRUND_HINWEIS } from '../../../_components/protokoll';
import { banUserFromTextAction } from '../../../blocklist/actions';
import ui from '../../../_components/adminUi.module.css';
import styles from '../detail.module.css';

export const metadata = {
  title: 'admin · konto sperren.',
  robots: { index: false, follow: false },
};

type Text = { user_id: string | null; pseudonym: string; body: string };

interface PageProps {
  params: Promise<{ uuid: string }>;
  searchParams: Promise<{ kommentar?: string; fehler?: string; reauth?: string }>;
}

export default async function AdminSperrenPage({ params, searchParams }: PageProps) {
  const { uuid } = await params;
  const { kommentar, fehler, reauth } = await searchParams;
  const session = await requireAdminWithMfa(sperrenZiel(uuid, kommentar));

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const texte = service.from(kommentar ? 'story_comments' : 'stories') as any;
  let anfrage = texte.select('user_id, pseudonym, body').eq('id', kommentar ?? uuid);
  if (kommentar) anfrage = anfrage.eq('story_id', uuid);
  const { data, error } = await anfrage.maybeSingle();
  if (error) console.error('[admin-sperren]', fehlerKurz(error));
  if (!data) notFound();

  const text = data as Text;
  const bericht = `/mit-glied/admin/inbox/${uuid}`;
  if (!text.user_id) redirect(`${bericht}?fehler=ohnekonto`);
  if (text.user_id === session.user.id) redirect(`${bericht}?fehler=selbst`);

  return (
    <ShellWrap session={session} pageLabel="konto sperren">
      <MemberPage>
        <PageHead eyebrow="konto sperren" title={<Clubname name={text.pseudonym} />} size="klein">
          {reauth === 'failed' && (
            <p className={ui.notice} role="alert">
              der 2fa-code war nicht aktuell. sperren wurde nicht ausgeführt. nimm den code, der
              gerade in deiner app steht, und probier nochmal.
            </p>
          )}
          {fehler && FEHLER[fehler] && (
            <p className={ui.notice} role="alert">
              {FEHLER[fehler]}
            </p>
          )}
        </PageHead>

        <Chapter eyebrow={kommentar ? 'der kommentar' : 'der bericht'}>
          <blockquote className={styles.bodyQuote}>{text.body}</blockquote>
          <p>
            sperr nur bei hass, abgesprochenen wellen oder wiederholten verstößen. sonst reicht es,
            den einen text wegzunehmen.
          </p>
        </Chapter>

        <Chapter eyebrow="was dann passiert" title="das lässt sich nicht zurückholen.">
          <p>
            <strong>weg:</strong> das konto mit allen berichten, auch denen unter „stimmen“, und mit
            allen kommentaren und reaktionen.
          </p>
          <p>
            <strong>bleibt:</strong> {!kommentar && 'dieser eine bericht, als abgelehnt. '}die adresse
            steht unlesbar auf der blocklist, damit sich niemand mit ihr neu anmeldet. dein grund steht
            dort und im protokoll.
          </p>
          <p>
            <strong>die person:</strong> sie bekommt sofort eine mail. darin steht, dass ihr konto
            gesperrt und gelöscht ist, dein grund, und wohin sie sich wenden kann.
          </p>
          <p>
            <strong>geirrt?</strong> unter „blocklist“ kannst du die adresse wieder freigeben. dann
            kann sich die person neu anmelden. ihr altes konto und ihre texte kommen nicht zurück.
          </p>
        </Chapter>

        <Chapter eyebrow="sperren" sunken>
          <form action={banUserFromTextAction} className={styles.banForm}>
            <input type="hidden" name="story_id" value={uuid} />
            {kommentar && <input type="hidden" name="comment_id" value={kommentar} />}
            <label className={ui.label} htmlFor="ban-reason">
              grund. ohne ihn geht sperren nicht.
            </label>
            <p id="ban-reason-hinweis" className={ui.hint}>
              {SPERRGRUND_HINWEIS}
            </p>
            <textarea
              id="ban-reason"
              name="grund"
              required
              rows={2}
              maxLength={500}
              className={ui.textarea}
              aria-describedby="ban-reason-hinweis"
            />
            <label className={ui.label} htmlFor="ban-totp">
              bestätigung mit 2fa-code
            </label>
            <p id="ban-totp-hinweis" className={ui.hint}>
              die sechs ziffern, die gerade in deiner authenticator-app stehen.
            </p>
            <input
              id="ban-totp"
              type="text"
              name="totp_code"
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              spellCheck={false}
              placeholder="123456"
              className={ui.codeInput}
              aria-describedby="ban-totp-hinweis"
            />
            <div className={ui.decide}>
              <LinkButton href={bericht} variant="ghost">
                abbrechen
              </LinkButton>
              <SubmitButton variant="primary" loadingLabel="einen moment">
                konto sperren und löschen
              </SubmitButton>
            </div>
          </form>
        </Chapter>
      </MemberPage>
    </ShellWrap>
  );
}

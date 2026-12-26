/** Inhalt der Löschseite, getrennt vom Login, damit /preview ihn zeigen kann. */

import { Notice, Page, PageHead, pageStyles } from '@/components/v2/Page';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { LinkButton } from '@/components/primitives/LinkButton';
import styles from './loeschen.module.css';
import { Mail } from '@/components/v2/Mail';
import { Clubname } from '@/components/v2/Clubname';

interface LoeschenContentProps {
  pseudonym: string;
  exPseudonym: string;
  error?: string;
  /** Löscht das Konto. Die Vorschau übergibt hier eine Aktion ohne Wirkung. */
  action: () => Promise<void>;
}

export function LoeschenContent({ pseudonym, exPseudonym, error, action }: LoeschenContentProps) {
  return (
    <Page>
      <PageHead
        eyebrow="konto löschen"
        title="weg ist weg."
        size="klein"
        lead="ein klick, dann bist du weg. wir fragen nicht warum, machen keine umfrage, kein „bist du dir sicher“."
      >
        <p>
          dein konto, dein name{' '}
          <strong>
            <Clubname name={pseudonym} />
          </strong>
          , deine mail, deine kommentare und reaktionen und alle berichte, die nicht unter
          „stimmen“ stehen: weg.
        </p>
        <p>
          was bleibt: deine berichte, die unter „stimmen“ stehen. dein name darunter wird zu{' '}
          <strong>
            <Clubname name={exPseudonym} />
          </strong>
          , der text bleibt, wie er ist. auch deine altersgruppe bleibt dazu gespeichert, falls du
          sie angegeben hast. haben wir mal was von dir heruntergenommen, bleibt der grund in unserem
          protokoll.
        </p>
        <p>
          soll ein bericht auch weg? dann schreib uns, bevor du dein konto löschst, von der
          mail-adresse, mit der du dich anmeldest:{' '}
          <a href="mailto:hello@smallp.club" className={pageStyles.link}>
            <Mail an="hello" />
          </a>
          . danach wissen wir nicht mehr, welcher von dir ist.
        </p>

        {error === 'delete_failed' && (
          <Notice eyebrow="hinweis" title="das hat gerade nicht geklappt.">
            probier es noch einmal, oder schreib uns an{' '}
            <a href="mailto:hello@smallp.club" className={pageStyles.link}>
              <Mail an="hello" />
            </a>
            .
          </Notice>
        )}

        <form action={action} className={styles.actions}>
          <SubmitButton variant="destructive" loadingLabel="einen moment">
            ja, jetzt löschen
          </SubmitButton>
          <LinkButton href="/mit-glied/eingang" variant="ghost">
            nein, zurück
          </LinkButton>
        </form>

        <p className={pageStyles.fine}>
          du kannst dich danach jederzeit neu anmelden. das wird dann ein neues konto mit neuem
          namen.
        </p>
      </PageHead>
    </Page>
  );
}

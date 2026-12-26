/** Inhalt der Löschseite, getrennt vom Login, damit /preview ihn zeigen kann. */

import Link from 'next/link';
import { Notice, Page, PageHead, pageStyles } from '@/components/v2/Page';
import { SubmitButton } from '@/components/primitives/SubmitButton';
import { LinkButton } from '@/components/primitives/LinkButton';
import { excerpt } from '../erfahrungen/neu/story-types';
import styles from './loeschen.module.css';
import { Mail } from '@/components/v2/Mail';
import { Clubname } from '@/components/v2/Clubname';

/** So viele Berichte nennt die Seite beim Anfang. Bei mehr steht der Link zu allen dabei. */
const GEZEIGT = 3;

interface LoeschenContentProps {
  pseudonym: string;
  exPseudonym: string;
  /** Texte der eigenen Berichte unter „stimmen“. `null`, wenn die Datenbank gerade nicht antwortet. */
  erschienene: string[] | null;
  error?: string;
  /** Löscht das Konto. Die Vorschau übergibt hier eine Aktion ohne Wirkung. */
  action: (formData: FormData) => Promise<void>;
}

export function LoeschenContent({
  pseudonym,
  exPseudonym,
  erschienene,
  error,
  action,
}: LoeschenContentProps) {
  // Weiß die Seite nicht, ob etwas erschienen ist, fragt sie lieber.
  const fragen = erschienene?.length !== 0;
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
          , deine mail, deine kommentare und reaktionen und deine berichte: weg.{' '}
          {fragen && 'bei berichten, die unter „stimmen“ stehen, entscheidest du unten selbst.'}
        </p>
        <p>
          haben wir mal was von dir nicht freigegeben oder heruntergenommen, bleibt der grund in
          unserem protokoll. in einer verschlüsselten sicherungskopie kann noch bis zu 60 tage etwas
          von dir stehen, dann löschen wir sie.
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

        <form action={action} className={styles.formular}>
          {fragen && (
            <fieldset className={styles.wahl}>
              <legend>
                {erschienene === null
                  ? 'was passiert mit berichten, die unter „stimmen“ stehen?'
                  : erschienene.length === 1
                    ? 'ein bericht von dir steht unter „stimmen“. was passiert mit ihm?'
                    : `${erschienene.length} berichte von dir stehen unter „stimmen“. was passiert mit ihnen?`}
              </legend>
              {erschienene && (
                <ul className={styles.anfaenge}>
                  {erschienene.slice(0, GEZEIGT).map((text, i) => (
                    <li key={i}>„{excerpt(text, 70)}“</li>
                  ))}
                </ul>
              )}
              {(!erschienene || erschienene.length > GEZEIGT) && (
                <p className={styles.hinweis} data-frage="">
                  alle siehst du unter{' '}
                  <Link href="/mit-glied/erfahrungen" className={pageStyles.link}>
                    deine berichte
                  </Link>
                  .
                </p>
              )}
              <label className={styles.option}>
                <input type="radio" name="berichte" value="mit" defaultChecked />
                <span>mitlöschen</span>
              </label>
              <label className={styles.option}>
                <input
                  type="radio"
                  name="berichte"
                  value="bleiben"
                  aria-describedby="bleiben-hinweis"
                />
                <span>unter geändertem namen stehen lassen</span>
              </label>
              <p id="bleiben-hinweis" className={styles.hinweis}>
                der text bleibt, darunter steht dann{' '}
                <strong>
                  <Clubname name={exPseudonym} />
                </strong>
                . wer deinen clubnamen kennt, erkennt ihn also wieder. auch deine altersgruppe bleibt dazu
                gespeichert, falls du sie angegeben hast. danach wissen wir nicht mehr, was von dir
                ist, und können es für dich nicht mehr löschen.
              </p>
            </fieldset>
          )}
          <div className={styles.actions}>
            <SubmitButton variant="destructive" loadingLabel="einen moment">
              ja, jetzt löschen
            </SubmitButton>
            <LinkButton href="/mit-glied/eingang" variant="ghost">
              nein, zurück
            </LinkButton>
          </div>
        </form>

        <p className={pageStyles.fine}>
          du kannst dich danach jederzeit neu anmelden. das wird dann ein neues konto mit neuem
          namen.
        </p>
      </PageHead>
    </Page>
  );
}

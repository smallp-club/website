import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { CLUBNAME_WORDS } from '@/lib/members/clubname';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { JoinInline } from '../JoinInline';
import { Kante } from '../Kante';
import { ClubnameProvider } from '../JoinInline/clubname';
import { Titelwand } from './Titelwand';
import styles from './Beitritt.module.css';
import { Mail } from '@/components/v2/Mail';

export interface BeitrittProps {
  /** Ein oder zwei Sätze, die zu der Seite passen, auf der man gerade ist. */
  lead: string;
  /** Kopf von /mit-glied: der Titel ist dann die Überschrift der Seite. */
  kopf?: boolean;
  /** Rückmeldung über dem Feld, z. B. „der link ist abgelaufen.“ */
  hinweis?: ReactNode;
  /** Was es drinnen gibt. Auf /mit-glied steht das ausführlich darunter. */
  drinnen?: boolean;
}

/**
 * Der eine Beitritt. Startseite, Club, Mythos, Shop und /mit-glied zeigen
 * dasselbe Stück: links klebt der Titel als Plakat an der hellen Wand, darauf ein
 * mintfarbener Streifen. Würfeln klebt einen neuen Streifen mit einem Clubnamen darüber.
 * Rechts sitzt das Feld glatt auf der Wand, denn was man ausfüllt, ist kein Papier.
 * Was links klebt, geht rechts mit dem Formular raus und liegt dann für die Person bereit.
 *
 * Neu und Wieder-da benutzen dasselbe Feld (`requestMagicLink`), und das steht dort.
 */
export function Beitritt({ lead, kopf = false, hinweis, drinnen = true }: BeitrittProps) {
  const Title = kopf ? 'h1' : 'h2';
  const Frame = kopf ? 'header' : 'section';
  return (
    <Frame
      id="beitritt"
      className={[styles.wand, kopf ? styles.kopf : ''].join(' ')}
      aria-labelledby="beitritt-titel"
      data-grund=""
      data-hinweis={hinweis ? '' : undefined}
    >
      <Title id="beitritt-titel" className={styles.nurVorlesen}>
        mit-glied. auch ohne-glied.
      </Title>
      <ClubnameProvider>
        <div className={styles.raster}>
          <Titelwand words={CLUBNAME_WORDS} />
          <div className={styles.feld}>
            {hinweis ?? <p className={styles.lead}>{lead}</p>}
            <JoinInline turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
            <div className={styles.klein}>
              <p>
                kostenlos. dein konto löschst du jederzeit selbst, nur berichte, die schon
                erschienen sind, bleiben stehen.
              </p>
              {drinnen && (
                <p>
                  {SCHREIBEN_OFFEN
                    ? 'drinnen gibt es deine eigene mit-glied-karte, den quellen-keller und ab dem zweiten tag platz für deinen eigenen bericht.'
                    : 'drinnen gibt es deine eigene mit-glied-karte und den quellen-keller.'}
                </p>
              )}
              <p>
                der betreff der mail verrät nichts. absender ist <Mail an="mit-glied" />, falls
                jemand mitliest. <Link href="/privacy/anonym-bleiben">so bleibst du anonym</Link>
              </p>
            </div>
          </div>
        </div>
      </ClubnameProvider>
      {!kopf && <Kante seite="oben" seed="beitritt" />}
      <Kante seite="unten" seed="beitritt" />
    </Frame>
  );
}

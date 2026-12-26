import type { ReactNode } from 'react';
import type { Echo } from '@/lib/members/resonance-shared';
import { PaperSkin } from '../PaperSkin';
import { Tape } from '../Tape';
import { echoSaetze, zettelZahl } from './echo';
import { Klebezettel } from './Klebezettel';
import styles from './Bericht.module.css';
import { Clubname } from '@/components/v2/Clubname';

export { echoSaetze } from './echo';

export interface BerichtProps {
  /** Bestimmt Papier, Farbe und Neigung. In Listen fortlaufend zählen. */
  seed: number;
  satzanfang: string;
  text: string;
  /** Unter dem Text: Clubname, Datum, Aktionen. */
  fuss: ReactNode;
  /** Zettel, die andere drangeklebt haben. */
  echo?: Echo;
  /** Weitere Zeilen auf demselben Blatt, z. B. Reaktionen. */
  children?: ReactNode;
}

/** Ein Erfahrungsbericht als Blatt mit Klebeband: auf „stimmen“, der Übersicht und der eigenen Berichtsseite. */
export function Bericht({ seed, satzanfang, text, fuss, echo, children }: BerichtProps) {
  return (
    <article className={styles.bericht} data-ton={seed % 3}>
      <Tape seed={seed} />
      <p className={styles.satzanfang}>{satzanfang}</p>
      <blockquote className={styles.text}>{text}</blockquote>
      <div className={styles.fuss}>{fuss}</div>
      {children}
      {echo && zettelZahl(echo) > 0 && <Klebezettel zahl={echo} seed={seed} />}
      <PaperSkin seed={121 + seed} sheen={false} />
    </article>
  );
}

/** Wer und wann, links im Fuß eines Berichts. */
export function Absender({
  name,
  datum,
  zusatz,
}: {
  name: string;
  datum?: string;
  zusatz?: string;
}) {
  return (
    <span className={styles.absender}>
      <span className={styles.name}>
        <Clubname name={name} />
      </span>
      {datum && <span className={styles.datum}>· {datum}</span>}
      {zusatz && <span className={styles.zusatz}>{zusatz}</span>}
    </span>
  );
}

/** Was außer dem ersten Satz noch da ist. Der erste steht als Titel darüber. */
export function EchoText({ echo }: { echo: Echo }) {
  const rest = echoSaetze(echo).slice(1).join(' ');
  const zettel = zettelZahl(echo);
  return (
    <>
      {rest && <p>{rest}</p>}
      {zettel > 0 && (
        <p>wer {zettel === 1 ? 'den' : 'die'} zettel drangeklebt hat, zeigen wir nicht.</p>
      )}
    </>
  );
}

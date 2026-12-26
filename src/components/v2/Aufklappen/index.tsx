import type { ReactNode } from 'react';
import styles from './Aufklappen.module.css';

/** Selten gebraucht und folgenreich: erst aufklappen, dann der Knopf. */
export function Aufklappen({
  titel,
  inZeile,
  children,
}: {
  titel: string;
  /** In einer Liste trennt schon die Zeile, dort ohne eigene Linie. */
  inZeile?: boolean;
  children: ReactNode;
}) {
  return (
    <details className={styles.aufklappen} data-in-zeile={inZeile || undefined}>
      <summary className={styles.titel}>
        <span>{titel}</span>
        <span className={styles.zeichen} aria-hidden="true" />
      </summary>
      <div className={styles.inhalt}>{children}</div>
    </details>
  );
}

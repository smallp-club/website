import type { ReactNode } from 'react';
import styles from './detail.module.css';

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
    <details className={styles.banDetails} data-in-zeile={inZeile || undefined}>
      <summary className={styles.banSummary}>
        <span>{titel}</span>
        <span className={styles.banMark} aria-hidden="true" />
      </summary>
      <div className={styles.banPanel}>{children}</div>
    </details>
  );
}

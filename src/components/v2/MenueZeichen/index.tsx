import styles from './MenueZeichen.module.css';

/**
 * Das Menü-Zeichen: ein kurzer und ein langer Strich, beide mit runden Enden.
 * Geöffnet sind sie gleich lang und werden zum X. Farbe kommt vom Text.
 */
export function MenueZeichen({ offen = false }: { offen?: boolean }) {
  return (
    <span className={styles.zeichen} data-offen={offen || undefined} aria-hidden="true">
      <span />
      <span />
    </span>
  );
}

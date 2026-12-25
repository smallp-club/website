'use client';

import styles from './not-found.module.css';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main-content" className={styles.root}>
      <p className={styles.code}>fehler</p>
      <h1 className={styles.heading}>hier klemmt was.</h1>
      <p className={styles.body}>
        liegt an uns, nicht an dir. lad die seite nochmal. klappt es wieder nicht, schreib an
        hello@smallp.club.
      </p>
      <button onClick={reset} className={styles.link}>
        nochmal laden
      </button>
    </main>
  );
}

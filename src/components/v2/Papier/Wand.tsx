'use client';

import { useEffect, useRef } from 'react';
import styles from './Wand.module.css';

/**
 * Die Ziegelwand hinter Plakaten. Der Rahmen braucht `position: relative` und `isolation: isolate`.
 * `hell`: Hier fällt mehr Licht auf die Wand, für den Kopf der Startseite.
 * `spaeter`: Sie hängt weiter unten, ihr Foto lädt erst, wenn man in die Nähe kommt.
 */
export function Wand({ spaeter = false, hell = false }: { spaeter?: boolean; hell?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!spaeter || !el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        delete el.dataset.spaeter;
        io.disconnect();
      },
      { rootMargin: '1600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [spaeter]);
  return (
    <div
      ref={ref}
      className={`${styles.wand} ${hell ? styles.hell : ''}`}
      data-wand=""
      data-spaeter={spaeter || undefined}
      aria-hidden="true"
    />
  );
}

'use client';

/** Zeigt eine Beispielkarte: Der Film läuft einmal, wenn man hinscrollt. Sonst steht das fertige Bild da. */

import { useEffect, useRef } from 'react';
import styles from './Karte.module.css';

const BILD = '/imagery/plakat/karte-hoch.webp';

export function KarteFilm({ alt }: { alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    // Kurz vorher laden und auf den Anfang stellen, damit nicht erst das Ende zu sehen ist.
    const nah = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        nah.disconnect();
        v.preload = 'auto';
        v.addEventListener('loadeddata', () => v.paused && (v.currentTime = 0.01), { once: true });
        v.load();
      },
      { rootMargin: '900px 0px' },
    );
    const da = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        da.disconnect();
        v.play().catch(() => {});
      },
      { threshold: 0.4 },
    );
    nah.observe(v);
    da.observe(v);
    return () => {
      nah.disconnect();
      da.disconnect();
    };
  }, []);

  return (
    <video
      ref={ref}
      className={styles.vorfuehrung}
      src="/imagery/plakat/karte-film.mp4"
      poster={BILD}
      preload="none"
      muted
      playsInline
      disablePictureInPicture
      aria-label={alt}
    />
  );
}

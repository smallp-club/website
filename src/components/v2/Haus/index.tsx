'use client';

import { useEffect, useRef } from 'react';
import { RASTER, type Raster } from './raster';
import styles from './Haus.module.css';

/**
 * Haus bei Nacht mit 100 Fenstern, in 45 brennt Licht: 45 von 100 Männern waren in der Umfrage
 * mit ihrer Penisgröße nicht zufrieden (Lever 2006). Die Zahl steckt im Bild, deshalb die Fenster
 * nie anders verteilen, ohne `raster.ts` neu zu erzeugen.
 *
 * Fertig ist immer das helle Bild, auch ohne JavaScript und bei weniger Bewegung. Kommt jemand
 * hingescrollt, liegt vorher eine dunkle Fassung darüber, in der nur ein Fenster hell ist. Daraus
 * wird Fenster für Fenster ausgeschnitten, einmal je Besuch. Danach ist sie leer und das Bild
 * dasselbe wie ohne Bewegung.
 */

/** So lange dauert es, bis das letzte Licht an ist. */
const DAUER = 3200;
/** Eine Lampe geht an, sie blendet nicht über. */
const ANGEHEN = 140;

const BREIT = '(min-width: 45rem)';

export function Haus({ alt, legende }: { alt: string; legende: string }) {
  const figur = useRef<HTMLDivElement>(null);
  const flaeche = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = figur.current;
    const canvas = flaeche.current;
    const stift = canvas?.getContext('2d');
    if (!el || !canvas || !stift) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const breit = matchMedia(BREIT);
    let bild = 0;
    let bereit = false;
    let vorbei = false;
    const leeren = () => {
      cancelAnimationFrame(bild);
      canvas.width = 0;
      canvas.hidden = true;
    };

    const anmachen = (raster: Raster) => {
      const start = performance.now();
      const n = raster.hell.length;
      const takt = (jetzt: number) => {
        const t = jetzt - start;
        let fertig = true;
        // Erst einzeln, dann immer schneller. Das erste Fenster ist schon hell.
        for (let i = 1; i < n; i++) {
          const seit = t - DAUER * (i / (n - 1)) ** 0.55;
          if (seit < ANGEHEN) fertig = false;
          if (seit > 0 && seit < ANGEHEN * 3) schneiden(stift, canvas, raster, i, seit / ANGEHEN);
        }
        if (fertig) leeren();
        else bild = requestAnimationFrame(takt);
      };
      bild = requestAnimationFrame(takt);
    };

    const start = new IntersectionObserver(
      (eintraege) => {
        const e = eintraege.at(-1);
        if (!e?.isIntersecting) return;
        // Wer das Haus schon hell gesehen hat, soll es nicht mehr dunkel werden sehen.
        if (!bereit) vorbei = true;
        else if (e.intersectionRatio < 0.45) return;
        else anmachen(RASTER[breit.matches ? 'breit' : 'schmal']);
        start.disconnect();
      },
      { threshold: [0, 0.45] },
    );

    const vorher = new IntersectionObserver(
      (eintraege) => {
        const e = eintraege.at(-1);
        if (!e?.isIntersecting) return;
        vorher.disconnect();
        const form = breit.matches ? 'breit' : 'schmal';
        const nacht = new Image();
        nacht.src = `/imagery/normal/haus-${form}-dunkel.webp`;
        nacht
          .decode()
          .then(() => {
            if (vorbei) return;
            canvas.width = nacht.naturalWidth;
            canvas.height = nacht.naturalHeight;
            canvas.hidden = false;
            stift.drawImage(nacht, 0, 0);
            schneiden(stift, canvas, RASTER[form], 0, 1);
            bereit = true;
          })
          .catch(() => {});
      },
      { rootMargin: '120% 0px' },
    );
    start.observe(el);
    vorher.observe(el);

    breit.addEventListener('change', leeren);
    return () => {
      vorbei = true;
      leeren();
      vorher.disconnect();
      start.disconnect();
      breit.removeEventListener('change', leeren);
    };
  }, []);

  return (
    <figure className={styles.figur}>
      <div ref={figur} className={styles.haus}>
        <picture>
          <source
            media={BREIT}
            srcSet="/imagery/normal/haus-breit.webp"
            width={2880}
            height={871}
          />
          <img
            src="/imagery/normal/haus-schmal.webp"
            width={1170}
            height={1222}
            alt={alt}
            loading="lazy"
            decoding="async"
            className={styles.bild}
          />
        </picture>
        <canvas ref={flaeche} hidden aria-hidden="true" className={styles.dunkel} />
      </div>
      <figcaption className={styles.legende}>{legende}</figcaption>
    </figure>
  );
}

/** Schneidet ein Fenster aus der dunklen Fassung, `ganz` von 0 bis 1. */
function schneiden(
  stift: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  raster: Raster,
  i: number,
  ganz: number,
) {
  const nr = raster.hell[i]!;
  const s = nr % raster.spalten;
  const z = Math.floor(nr / raster.spalten);
  const x = Math.round((raster.links + s * raster.breite) * canvas.width);
  const y = Math.round((raster.oben + z * raster.hoehe) * canvas.height);
  const b = Math.round((raster.links + (s + 1) * raster.breite) * canvas.width) - x;
  const h = Math.round((raster.oben + (z + 1) * raster.hoehe) * canvas.height) - y;
  if (ganz >= 1) {
    stift.clearRect(x, y, b, h);
    return;
  }
  stift.save();
  stift.globalCompositeOperation = 'destination-out';
  stift.globalAlpha = ganz * 0.5;
  stift.fillRect(x, y, b, h);
  stift.restore();
}

'use client';

import { Link } from '@/i18n/navigation';
import { useRef } from 'react';
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import { MYTH_COUNT_WORD } from '@/content/data/myths';
import { Kante } from '../Kante';
import { Aushang, Buehne, usePapier, Wand } from '../Papier';
import { Poster } from './Poster';
import styles from './Plakat.module.css';

export interface MythPasteProps {
  myth: string;
  fact: string;
  source: string;
  href: string;
}

/**
 * Section 3 — der Mythos wird überklebt.
 *
 * Gepinnte Bühne: Das alte Plakat „angeblich." hängt an der Wand. Beim Scrollen
 * wird das neue Plakat „wahr ist." oben angesetzt und unter dem Quast nach
 * unten abgerollt. Der Mythos wird nicht durchgestrichen, er verschwindet unter
 * dem Fakt, eine Kante bleibt sichtbar (COLOR_CONCEPT, Geltungsbereich der
 * Doktrin: interaktiver Reveal darf cinematisch sein, liest aber nie als
 * Korrektur). Zurückscrollen rollt das Plakat wieder auf.
 *
 * Ohne 3D zieht ein clip-path den Bogen auf. Screenreader hören beide Sätze.
 * Reduced Motion: keine Pin-Strecke, beide Plakate hängen nebeneinander.
 * Beide Varianten kommen im HTML, CSS schaltet per prefers-reduced-motion um.
 * So weichen Server- und Client-Render nie voneinander ab.
 */
export function MythPaste({ myth, fact, source, href }: MythPasteProps) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // Ein Mausrad springt, Papier nicht: Die Feder macht daraus eine ruhige Bewegung.
  const glide = useSpring(scrollYProgress, { stiffness: 190, damping: 36, restDelta: 0.0005 });
  const pasted = useTransform(glide, [0.06, 0.86], [0, 1]);
  const clip = useTransform(pasted, (v) => `inset(0% 0% ${100 - v * 100}% 0%)`);
  const paint = useRef<((p: number) => void) | null>(null);
  useMotionValueEvent(pasted, 'change', (p) => paint.current?.(p));

  usePapier(ref, {
    sheets: (el) =>
      [...el.querySelectorAll<HTMLElement>('[data-papier-ersatz]')].map((p, i) => ({
        el: p,
        seed: 5 + i * 9,
        z: i * 0.006,
      })),
    options: (el) => ({ brick: el.querySelector<HTMLElement>('[data-wand]'), shade: 0.7 }),
    ready(v, { flat, unroll }) {
      const [old, fresh] = v.blaetter;
      if (!old || !fresh) return;
      const brush = v.studio.brush();
      v.scene.add(brush.group);
      flat(old);
      flat(fresh);
      paint.current = (p) => {
        unroll(v, fresh, p, brush, true);
        v.touch();
      };
      paint.current(pasted.get());
      return () => {
        paint.current = null;
      };
    },
  });

  return (
    <>
      <section className={styles.mythStill} aria-labelledby="plakat-myth-still">
        <h2 id="plakat-myth-still" className={styles.eyebrowDark}>mythen</h2>
        <Aushang className={styles.mythStillGrid} shade={0.3}>
          <Poster tone="old" tilt={-1} className={styles.mythPoster} seed={myth} ersatz="alt">
            <MythText myth={myth} />
          </Poster>
          <Poster tone="deep" tilt={0.6} className={styles.mythPoster} seed={fact} ersatz="neu">
            <FactText fact={fact} />
          </Poster>
        </Aushang>
        <MythFoot source={source} href={href} />
      </section>

    <section ref={ref} className={styles.myth} aria-labelledby="plakat-myth" data-grund="">
      <div className={styles.mythSticky}>
        <Wand spaeter />
        <div className={styles.mythShade} aria-hidden="true" />
        <h2 id="plakat-myth" className={styles.eyebrowOnWall}>mythen</h2>

        <div className={styles.mythSlot}>
          <Poster tone="old" tilt={-1.2} className={`${styles.mythPoster} ${styles.mythUnder}`} seed={myth} ersatz="alt">
            <MythText myth={myth} />
          </Poster>
          <motion.div className={styles.mythOver} style={{ clipPath: clip }}>
            <Poster tone="deep" tilt={0.5} className={styles.mythPoster} seed={fact} ersatz="neu">
              <FactText fact={fact} />
            </Poster>
          </motion.div>
        </div>
        <Buehne className={styles.mythBuehne} />

        <MythFoot source={source} href={href} onWall />
      </div>
      <Kante seite="oben" seed="mythos" />
      <Kante seite="unten" seed="mythos" />
    </section>
    </>
  );
}

function MythText({ myth }: { myth: string }) {
  return (
    <p className={styles.mythText}>
      <span className={styles.prefixMyth}>angeblich.</span> {myth}
    </p>
  );
}

function FactText({ fact }: { fact: string }) {
  return (
    <p className={styles.factText}>
      <span className={styles.prefixFact}>wahr ist.</span> {fact}
    </p>
  );
}

function MythFoot({ source, href, onWall }: { source: string; href: string; onWall?: boolean }) {
  return (
    <div className={onWall ? styles.mythFootWall : styles.mythFoot}>
      <p className={styles.sourceLine}>quelle: {source}</p>
      <Link href={href} className={styles.inlineLink}>
        alle {MYTH_COUNT_WORD} mythen <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

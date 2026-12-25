'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { MotionConfig, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { Poster } from '@/components/v2/Plakat/Poster';
import { CHAPTERS } from '../../../club/chapters';
import type { PosterChapter } from '@/components/v2/Wall3d/types';
import { Sheet } from '@/components/v2/Wall3d/Sheet';
import styles from './TearWall.module.css';

/**
 * B, abreißen: Über jedem Kapitel klebt ein altes Plakat mit dem Titel. Man
 * zieht es mit Finger oder Maus zur Seite ab, oben bleibt ein Fetzen hängen.
 * Tippen und Tastatur gehen auch. Gezogen wird seitlich, damit das Scrollen
 * am Handy frei bleibt.
 */
export function TearWall() {
  const [torn, setTorn] = useState<ReadonlySet<number>>(new Set());
  const all = torn.size === CHAPTERS.length;
  return (
    <MotionConfig reducedMotion="user">
      <section className={styles.wall} aria-label="über den club">
        <Image src="/imagery/plakat/wall-dusk.webp" alt="" fill sizes="100vw" className={styles.photo} />
        <div className={styles.inner}>
          <button
            type="button"
            className={styles.all}
            onClick={() => setTorn(all ? new Set() : new Set(CHAPTERS.map((_, i) => i)))}
          >
            {all ? 'alle wieder ankleben' : 'alle abreißen'}
          </button>
          <ol className={styles.list} role="list">
            {CHAPTERS.map((c, i) => (
              <li key={c.nr} className={styles.item}>
                <Sheet c={c} seed={1} />
                <Cover c={c} i={i} torn={torn.has(i)} onTear={() => setTorn((s) => new Set(s).add(i))} />
              </li>
            ))}
          </ol>
        </div>
      </section>
    </MotionConfig>
  );
}

function Cover({ c, i, torn, onTear }: { c: PosterChapter; i: number; torn: boolean; onTear: () => void }) {
  const calm = useReducedMotion();
  const x = useMotionValue(0);
  // Nach einem Zug feuert der Browser noch einen Klick. Der zählt nicht als Tippen.
  const dragged = useRef(false);
  const rotate = useTransform(x, [-400, 0, 400], [-16, 0, 16]);
  const y = useTransform(x, (v) => Math.abs(v) * 0.22);
  const tone = i % 2 ? 'paper' : 'deep';
  const face = (
    <Poster tone={tone} seed={i} className={styles.face}>
      <span className={styles.coverNr}>{c.nr}</span>
      <span className={styles.coverTitle}>{c.title}</span>
    </Poster>
  );
  return (
    <div className={styles.cover} data-torn={torn || undefined}>
      {/* Der Fetzen, der oben hängen bleibt */}
      <div className={styles.rest} aria-hidden="true">{face}</div>
      <motion.div
        className={styles.fall}
        initial={false}
        animate={torn ? { translateY: '130%', opacity: 0 } : { translateY: '0%', opacity: 1 }}
        transition={
          torn
            ? { translateY: { duration: 0.85, ease: [0.5, 0, 0.8, 0.4] }, opacity: { duration: 0.25, delay: calm ? 0 : 0.6 } }
            : { duration: 0 }
        }
        onAnimationComplete={() => {
          if (!torn) x.set(0);
        }}
      >
        <motion.button
          type="button"
          className={styles.grab}
          style={{ x, y, rotate }}
          drag={torn || calm ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.75}
          dragMomentum={false}
          onPointerDown={() => {
            dragged.current = false;
          }}
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={(_, info) => {
            if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) {
              onTear();
              if (!calm) animate(x, Math.sign(info.offset.x) * 320, { duration: 0.8 });
            }
          }}
          onClick={(e) => {
            // detail 0 = Tastatur oder Screenreader, das gilt immer
            if (e.detail === 0 || !dragged.current) onTear();
          }}
          disabled={torn}
          aria-label={`plakat abreißen: ${c.title}`}
        >
          {face}
          <span className={styles.hint} aria-hidden="true">abreißen</span>
        </motion.button>
      </motion.div>
    </div>
  );
}

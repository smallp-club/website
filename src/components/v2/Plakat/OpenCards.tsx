'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { Link } from '@/i18n/navigation';
import { Hilfe } from '../Hilfe';
import { Kante } from '../Kante';
import { caveat } from './fonts';
import { Poster } from './Poster';
import styles from './Plakat.module.css';
import { MACHER } from '@/content/macher';

const EASE = [0.16, 1, 0.3, 1] as const;

interface Card {
  ask: string;
  answer: ReactNode;
  link: { href: string; label: string };
  tilt: number;
}

/**
 * Die vier Fragen, die jemand stellt, bevor er seine Mail hergibt.
 * Jede Antwort muss mit /club, /shop, /partner und /datenschutz übereinstimmen.
 * Ändert sich dort etwas, ändert sich diese Liste mit.
 */
const CARDS: ReadonlyArray<Card> = [
  {
    ask: 'wer steckt dahinter?',
    answer: `drei freunde. die seite hat ${MACHER} gebaut, von beruf designer. keine praxis, keine therapie, keine pille.`,
    link: { href: '/club', label: 'mehr über den club' },
    tilt: -0.7,
  },
  {
    ask: 'was kostet das?',
    answer:
      'nichts. sticker und kleidung sollen die seite mal tragen, der shop ist aber noch zu. von organisationen nehmen wir kein geld.',
    link: { href: '/shop', label: 'shop-vorschau' },
    tilt: 0.6,
  },
  {
    ask: 'was wisst ihr über mich?',
    answer: (
      <>
        <strong>nach deinem echten namen fragen wir nicht.</strong> wir tracken dich nicht, und
        deine daten verkaufen wir an niemanden.
        <span className={styles.cardMore}>
          gespeichert sind deine mail, dein clubname, seit wann du dabei bist, ob du post willst,
          was du hier schreibst und wo du reagierst. deine altersgruppe nur, wenn du sie angibst.
        </span>
        <span className={styles.cardMore}>
          deine ip-adresse sehen die firmen, bei denen die seite läuft. forderst du einen link an,
          bleibt sie bis zu zwei tage gespeichert, gegen spam.
        </span>
      </>
    ),
    link: { href: '/datenschutz', label: 'alles im datenschutz' },
    tilt: 0.5,
  },
  {
    ask: 'woher habt ihr die zahlen?',
    answer:
      'aus studien. wer sie gemacht hat und wann, steht immer dabei, meistens auch, wie viele mitgemacht haben. den link zur studie gibt es dazu.',
    link: { href: '/mythen', label: 'alle mythen mit quellen' },
    tilt: -0.5,
  },
];

const DECALS = [
  { text: 'no measure, no pressure.', cls: 'decalRound', tilt: -8 },
  { text: 'auch ohne-glied.', cls: 'decalTape', tilt: -3 },
] as const;

/**
 * Section 6 — karten auf den tisch.
 *
 * Alle Antworten liegen offen, nichts muss umgedreht werden: wer misstraut,
 * soll Antworten nicht freispielen. Die Karten rutschen beim ersten Sehen
 * nacheinander vom Stapel an ihren Platz, der Text ist dabei immer lesbar.
 * Die Sticker lassen sich mit der Maus abziehen und neu kleben.
 */
export function OpenCards() {
  // Grenze ist der ganze Abschnitt: Mit engerer Grenze zieht Framer die Sticker
  // beim Laden von der Kante auf den Text.
  const table = useRef<HTMLElement>(null);
  const [canDrag, setCanDrag] = useState(false);
  useEffect(() => {
    setCanDrag(
      window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)').matches,
    );
  }, []);

  return (
    <section
      ref={table}
      className={`${styles.cards} ${caveat.variable}`}
      aria-labelledby="plakat-karten"
      data-grund=""
    >
      <MotionConfig reducedMotion="user">
        <h2 id="plakat-karten" className={`${styles.h2} ${styles.cardsTitle}`}>
          karten auf den tisch.
        </h2>
        <div className={styles.cardsTable}>
          <ul className={styles.cardsList} role="list">
            {CARDS.map((c, i) => (
              <motion.li
                key={c.ask}
                className={styles.cardCell}
                initial={{ y: 24, rotate: 4 }}
                whileInView={{ y: 0, rotate: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.42,
                  delay: (i % 2) * 0.08,
                  ease: EASE,
                }}
              >
                <Poster tone="paper" tilt={c.tilt} seed={40 + i} className={styles.card}>
                  <h3 className={styles.cardAsk}>{c.ask}</h3>
                  <p className={styles.cardAnswer}>{c.answer}</p>
                  <Link href={c.link.href} className={styles.cardLink}>
                    {c.link.label} <span aria-hidden="true">→</span>
                  </Link>
                </Poster>
              </motion.li>
            ))}
          </ul>
          {DECALS.map((d) => (
            <motion.span
              key={d.text}
              aria-hidden="true"
              className={`${styles.decal} ${styles[d.cls]} ${styles.cardDecal}`}
              initial={{ scale: 1.3, rotate: d.tilt * 2.5 }}
              whileInView={{ scale: 1, rotate: d.tilt }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 18,
                delay: 0.5,
              }}
              drag={canDrag}
              dragConstraints={table}
              dragElastic={0.12}
              whileDrag={{ scale: 1.14, rotate: 0, zIndex: 8 }}
              data-draggable={canDrag || undefined}
            >
              {d.text}
            </motion.span>
          ))}
        </div>
        <Hilfe className={styles.cardsHelp} />
        <p className={styles.cardsNote}>
          die bilder auf dieser seite hat eine ki gemacht. der satz auf den plakaten ist von uns.
        </p>
      </MotionConfig>
      <Kante seite="oben" seed="karten" />
    </section>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from '@/i18n/navigation';
import { caveat } from './fonts';
import styles from './Plakat.module.css';
import { PaperSkin } from '../PaperSkin';
import { Tape } from '../Tape';
import { Clubname } from '@/components/v2/Clubname';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { MACHER, VOM_CLUB, VOM_CLUB_TEXT } from '@/content/macher';

export type VoiceNote =
  | { kind: 'story'; id: string; body: string; pseudonym: string }
  | { kind: 'prompt'; id: string; prompt: string };

const PAPERS = ['notePaper', 'noteKraft', 'noteAct', 'noteLined', 'noteCream'] as const;
const TILTS = [-2.2, 1.6, -0.8, 2.4, -1.4, 1];
const SPRING = { type: 'spring', stiffness: 160, damping: 24 } as const;

/**
 * Section 5 — Stimmen als Zettel an der Wand.
 *
 * Echte, freigegebene Berichte stehen als Handschrift-Zettel mit Pseudonym.
 * Solange es zu wenige gibt, füllen leere Zettel mit den fünf Schreib-
 * Prompts die Wand. Es werden nie Stimmen erfunden (keine Fake-Testimonials).
 */
export function Voices({ notes }: { notes: ReadonlyArray<VoiceNote> }) {
  const wall = useRef<HTMLUListElement>(null);
  // Zettel lassen sich nur mit Maus/Trackpad verschieben. Auf Touch würde
  // Ziehen das Scrollen blockieren. Erst nach dem Mount entschieden, damit
  // Server und Client dasselbe HTML liefern.
  const [canDrag, setCanDrag] = useState(false);
  useEffect(() => {
    setCanDrag(window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }, []);

  return (
    <section className={`${styles.voices} ${caveat.variable}`} aria-labelledby="plakat-voices">
      <div className={styles.voicesHead}>
        <h2 id="plakat-voices" className={styles.h2}>
          stimmen.
        </h2>
        <p className={styles.body}>
          hier steht, was mit-glieder sonst keinem sagen. unter ihrem clubnamen. {MACHER} vom club
          liest jeden text, bevor er an die wand kommt.
        </p>
      </div>

      <ul className={styles.notes} ref={wall}>
        {notes.map((n, i) => (
          <motion.li
            key={n.id}
            className={`${styles.note} ${styles[PAPERS[i % PAPERS.length]!]}`}
            initial={{
              y: -40,
              scale: 0.94,
              rotate: TILTS[i % TILTS.length]! * 3,
            }}
            whileInView={{ y: 0, scale: 1, rotate: TILTS[i % TILTS.length]! }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ ...SPRING, delay: i * 0.08 }}
            drag={canDrag && n.kind === 'story'}
            dragConstraints={wall}
            dragElastic={0.15}
            dragMomentum={false}
            whileDrag={{
              scale: 1.05,
              rotate: 0,
              zIndex: 6,
              cursor: 'grabbing',
            }}
            data-draggable={(canDrag && n.kind === 'story') || undefined}
          >
            <Tape seed={i + 2} />
            {n.kind === 'story' ? (
              <figure className={styles.noteFigure}>
                <blockquote className={styles.noteHand}>{n.body}</blockquote>
                <figcaption className={styles.noteName}>
                  <Clubname name={n.pseudonym} />
                  {VOM_CLUB.includes(n.id) && `, ${VOM_CLUB_TEXT}`}
                </figcaption>
              </figure>
            ) : !SCHREIBEN_OFFEN ? (
              <div className={styles.notePrompt}>
                <span className={styles.notePromptLabel}>hier ist noch platz.</span>
                <span className={styles.notePromptBlank}>
                  schreiben geht gerade nicht. wir wollen dich vorher ausdrücklich fragen, ob wir
                  deinen text zeigen dürfen, und diese frage fehlt noch.
                </span>
              </div>
            ) : (
              // Genau ein freier Zettel, voll beschriftet: eine Einladung, kein Ladefehler.
              <a href="#beitritt" className={styles.notePrompt}>
                <span className={styles.notePromptLabel}>hier ist platz für deinen bericht.</span>
                <span className={styles.notePromptBlank}>
                  fang zum beispiel so an: {n.prompt} schreiben kannst du ab dem zweiten tag als
                  mit-glied.
                </span>
              </a>
            )}
            <PaperSkin seed={81 + i} sheen={false} />
          </motion.li>
        ))}
      </ul>

      <div className={styles.voicesFoot}>
        <Link href="/stimmen" className={styles.inlineLinkDark}>
          zu den stimmen <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

import type { ReactionKind } from '@/lib/supabase/types';
import { REACTION_KINDS, REACTION_LABEL } from '@/lib/members/resonance-shared';
import { PaperSkin } from '../PaperSkin';
import { random, toNumber, type Seed } from '../PaperSkin/papier';
import styles from './Bericht.module.css';

/**
 * Wo an der Unterkante geklebt wird, erst an freien Stellen, dann halb übereinander.
 * Abstand von rechts in Prozent, Versatz nach unten in rem. Mehr als fünf kleben
 * nicht dran, sonst verschwindet der Bericht. Die Zahl steht im Text daneben.
 */
const STELLEN = [
  [2, 0.1],
  [40, 0.45],
  [69, -0.25],
  [17, 2.5],
  [53, 2.4],
] as const;

/** Von jeder Art einer, dann reihum weiter, damit kein Wort die anderen verdrängt. */
function auswahl(zahl: Record<ReactionKind, number>): ReactionKind[] {
  const zettel: ReactionKind[] = [];
  for (let runde = 0; zettel.length < STELLEN.length; runde++) {
    const dran = REACTION_KINDS.filter((art) => zahl[art] > runde);
    if (dran.length === 0) break;
    zettel.push(...dran);
  }
  return zettel.slice(0, STELLEN.length);
}

export interface KlebezettelProps {
  zahl: Record<ReactionKind, number>;
  seed: Seed;
  /** Gerade selbst drangeklebt: Der Zettel drückt sich einmal an. */
  frisch?: boolean;
}

/** Die Zettel, die andere unten an einen Bericht geklebt haben. Nur Bild, der Text steht daneben. */
export function Klebezettel({ zahl, seed, frisch = false }: KlebezettelProps) {
  const start = toNumber(seed) % 997;
  return (
    <span className={styles.zettel} aria-hidden="true">
      {auswahl(zahl).map((art, i) => {
        const r = random(start * 7 + i);
        const [rechts, runter] = STELLEN[i]!;
        const dreh = (i % 2 ? 1 : -1) * (1.5 + r() * 6);
        return (
          <span
            key={`${art}-${i}`}
            className={styles.klebezettel}
            data-art={art}
            data-frisch={frisch || undefined}
            style={{
              right: `${(rechts + (r() - 0.5) * 4).toFixed(1)}%`,
              top: `${(runter + (r() - 0.5) * 0.5).toFixed(2)}rem`,
              rotate: `${dreh.toFixed(1)}deg`,
            }}
          >
            {REACTION_LABEL[art]}
            <PaperSkin seed={start + 301 + i} sheen={false} />
          </span>
        );
      })}
    </span>
  );
}

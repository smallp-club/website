'use client';

import { useRef, useState, type RefObject } from 'react';
import { Button } from '@/components/primitives/Button';
import { SITE_URL } from '@/lib/seo';
import { Buehne, usePapier } from '../Papier';
import { PaperSkin } from '../PaperSkin';
import { random } from '../PaperSkin/papier';
import { wegenDir } from './worte';
import styles from './Einladung.module.css';

const LINK = `${SITE_URL}/mit-glied`;
const TEXT = 'ein club für alle, die beim längenvergleich nicht mehr mitmachen.';

/** Acht Abreißzettel. Die Knöpfe reißen sie in dieser Folge ab, niemand reißt von links nach rechts. */
const REIHE = [3, 4, 0, 7, 1, 6, 5, 2];

export interface EinladungProps {
  /** Wie viele über den eigenen Link gekommen sind. Ohne Angabe wird nicht gezählt, und das steht dann auch da. */
  zahl?: number;
}

/**
 * „noch platz im club“: ein Aushang mit Abreißzetteln an derselben hellen Wand wie der Beitritt.
 * Wer einen abreißt, hat den Link in der Zwischenablage. Die Knöpfe daneben tun dasselbe, die
 * Zettel selbst sind für Vorleseprogramme Deko. Ist der letzte weg, hängt ein neuer Aushang da.
 */
export function Einladung({ zahl }: EinladungProps) {
  const [ab, setAb] = useState<ReadonlySet<number>>(new Set());
  const [aushang, setAushang] = useState(0);
  const [stand, setStand] = useState<'' | 'kopiert' | 'geteilt' | 'ging-nicht'>('');
  const reissen = useRef<((i: number) => void) | null>(null);

  const abreissen = (i = REIHE.find((n) => !ab.has(n))) => {
    if (i === undefined || ab.has(i)) return;
    reissen.current?.(i);
    setAb(new Set(ab).add(i));
    if (ab.size + 1 < REIHE.length) return;
    setTimeout(() => {
      setAb(new Set());
      setAushang((n) => n + 1);
    }, 1400);
  };

  const kopieren = async (i?: number) => {
    try {
      await navigator.clipboard.writeText(LINK);
      abreissen(i);
      setStand('kopiert');
    } catch {
      setStand('ging-nicht');
    }
  };

  const teilen = async () => {
    if (!navigator.share) return kopieren();
    try {
      await navigator.share({ text: TEXT, url: LINK });
      abreissen();
      setStand('geteilt');
    } catch (err) {
      // Wer das Menü wieder zumacht, hat nichts falsch gemacht.
      if (!(err instanceof DOMException && err.name === 'AbortError')) setStand('ging-nicht');
    }
  };

  return (
    <section className={styles.wand} aria-labelledby="einladung-titel" id="einladen">
      <div className={styles.raster}>
        <div className={styles.links}>
          <Zettelwand key={aushang} ab={ab} nimm={kopieren} reissen={reissen} />
        </div>

        <div className={styles.worte}>
          <h2 id="einladung-titel" className={styles.titel}>
            {zahl ? wegenDir(zahl) : 'hol noch wen dazu.'}
          </h2>
          <p className={styles.text}>
            {zahl === undefined
              ? 'reiß einen zettel ab, dann hast du den link. er führt zur anmeldung, dein clubname steht nicht drin.'
              : 'reiß einen zettel ab, dann hast du deinen link. er führt zur anmeldung. drin steckt eine zufallsnummer zum zählen, nicht dein clubname.'}
          </p>
          <div className={styles.knoepfe}>
            <Button className={styles.nurHandy} onClick={teilen}>
              link teilen
            </Button>
            <Button className={styles.nurMaus} onClick={() => kopieren()}>
              link kopieren
            </Button>
            <button type="button" className={styles.leise} onClick={() => kopieren()}>
              oder kopieren
            </button>
          </div>
          <p className={styles.stand} role="status">
            {stand === 'kopiert' && 'kopiert. jetzt weitergeben.'}
            {stand === 'geteilt' && 'danke fürs weitersagen.'}
            {stand === 'ging-nicht' && 'hat nicht geklappt. markier den link hier und kopier ihn:'}
          </p>
          <p className={styles.link}>{LINK.replace('https://', '')}</p>
          <p className={styles.klein}>
            {zahl === undefined
              ? 'wir zählen nicht mit und erfahren nicht, wem du den link schickst.'
              : zahl === 0
                ? 'steht noch auf null. das sagt nichts über dich. gezählt wird nur, wer drinnen ja sagt, immer montags.'
                : 'mitgezählt wird nur, wer das drinnen erlaubt hat. du siehst die zahl, nie einen namen. kethe sieht, welcher clubname wen geholt hat. neu gezählt wird montags.'}
          </p>
        </div>
      </div>
    </section>
  );
}

interface ZettelwandProps {
  ab: ReadonlySet<number>;
  nimm(i: number): void;
  /** Hier hinterlegt die 3D-Fassung, wie ein Zettel abreißt. Ohne sie ist er einfach weg. */
  reissen: RefObject<((i: number) => void) | null>;
}

function Zettelwand({ ab, nimm, reissen }: ZettelwandProps) {
  const root = useRef<HTMLDivElement>(null);

  usePapier(root, {
    sheets: (el) =>
      [...el.querySelectorAll<HTMLElement>('[data-papier-ersatz]')].map((p, i) =>
        i
          ? // Die Zettel sind eingeschnitten, kein eigenes Blatt: nur ein Hauch Kante.
            { el: p, seed: 211 + i * 7, z: 0.003, edge: 0.3, crease: 0.36, segments: 28 }
          : { el: p, seed: 211 },
      ),
    options: () => ({ shade: 0.42 }),
    ready(v, { flat, strip }) {
      v.blaetter.forEach(flat);
      const zettel = v.blaetter.slice(1);
      const felder = root.current!.querySelectorAll<HTMLElement>('[data-zettel]');
      const riss = (i: number) => {
        const b = zettel[i]!;
        const r = random(i * 17 + 5);
        v.split(b, b.h * (0.1 + r() * 0.16), (r() - 0.5) * 0.05, (r() - 0.5) * 0.02);
        return b;
      };
      zettel.forEach((b, i) => {
        if (felder[i]!.dataset.ab !== undefined) {
          riss(i).u.uTear.value.z = -99;
          b.fade(0);
          return;
        }
        // Unten steht jeder Zettel ein wenig ab, keiner so wie der andere.
        const r = random(i * 11 + 3);
        b.u.uPeel.value.set(0, -1, b.h * (r() * 0.3 - 0.1), 0.5);
        b.u.uTurn.value = 0.08 + r() * 0.24;
      });
      reissen.current = (i) => {
        const b = riss(i);
        const boden = v.H / 2 + b.home.y + b.h;
        v.play(
          1.05,
          (p) => {
            strip(b, p, { side: i % 2 ? 1 : -1, von: 'unten', floor: boden });
            // So ein kleiner Zettel bleibt nah an der Wand, sonst wirft er einen Schatten wie ein Plakat.
            b.g.position.z = b.home.z + (b.g.position.z - b.home.z) * 0.1;
            b.u.uTurn.value *= 0.32;
          },
          () => b.fade(0),
        );
      };
      return () => {
        reissen.current = null;
      };
    },
  });

  return (
    <div ref={root} className={styles.aushang} aria-hidden="true">
      <div className={styles.bogen} data-poster="" data-papier-ersatz="">
        <p className={styles.gross}>
          noch platz
          <br />
          im club.
        </p>
        <p className={styles.dazu}>kostenlos. eine mail reicht.</p>
        <PaperSkin seed="einladung" sheen={false} />
      </div>
      <div className={styles.zettel}>
        {REIHE.map((_, i) => (
          <span
            key={i}
            className={styles.platz}
            data-ab={ab.has(i) || undefined}
            onClick={() => !ab.has(i) && nimm(i)}
          >
            <span
              className={styles.streifen}
              data-papier-ersatz=""
              data-zettel={i}
              data-ab={ab.has(i) || undefined}
            >
              smallp.club
            </span>
          </span>
        ))}
      </div>
      <Buehne className={styles.buehne} />
    </div>
  );
}

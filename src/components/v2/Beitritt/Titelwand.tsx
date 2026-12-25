'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { useClubname } from '../JoinInline/clubname';
import { Buehne, usePapier } from '../Papier';
import { PaperSkin } from '../PaperSkin';
import styles from './Beitritt.module.css';
import { Clubname } from '@/components/v2/Clubname';

/** So viele Streifen gibt es. Drei liegen übereinander, der vierte ist der nächste. */
const LAGEN = 4;
/**
 * Von Hand geklebt: Kein Streifen sitzt wie der davor. Grad, dann Versatz in
 * Hundertsteln der Schriftgröße, dann von welcher Seite er kommt und wo er zuerst
 * trifft. Die Folge ist gerechnet: In jeder Breite bleiben über einem Pixel Luft,
 * bevor unter dem neuen Streifen etwas vom alten Namen hervorschaut.
 */
const SITZ = [
  { grad: -1.4, x: 0, y: 0, side: 1, at: -0.12 },
  { grad: -0.1, x: -10, y: -1, side: -1, at: 0.16 },
  { grad: -1.5, x: -1, y: -1, side: 1, at: -0.2 },
  { grad: 0, x: 4, y: -1, side: 1, at: 0.08 },
  { grad: -0.8, x: -5, y: 2, side: -1, at: -0.06 },
  { grad: -1.6, x: 5, y: 1, side: 1, at: 0.2 },
  { grad: -0.2, x: -9, y: 1, side: -1, at: 0.02 },
] as const;
/** So lange wartet der erste Wurf höchstens auf die freien Namen. */
const WAIT = 1500;
/** Danach fragt der Würfel nach, ob die Namen noch frei sind. */
const STALE = 60_000;
/** Was nach dem Absenden aus dem Namen geworden ist. */
const STAND = {
  frei: 'liegt eine stunde für dich bereit. öffne den link in diesem browser, dann heißt du so. schon dabei? dann bleibt dein name.',
  weg: 'ist schon weg. neu hier? dann würfelst du drinnen weiter.',
  offen: 'können wir gerade nicht zurücklegen. neu hier? dann würfelst du drinnen weiter.',
};
const sitz = (wurf: number) => SITZ[wurf % SITZ.length]!;

/**
 * „mit-glied. auch ohne-glied.“ als Titelplakat. Das letzte Wort steht auf einem
 * Streifen, wie man ihn über Plakate klebt, wenn sich etwas ändert. Jeder Wurf
 * klebt einen neuen Namen darüber. Der oberste geht mit dem Mailfeld daneben raus.
 *
 * Das HTML steht sofort da und bleibt ohne 3D bedienbar. Welche Namen noch frei
 * sind, holt der Würfel frisch, bevor jemand drückt. Klappt das nicht, würfelt er
 * mit `words` und verspricht nichts.
 */
export function Titelwand({ words }: { words: ReadonlyArray<string> }) {
  const root = useRef<HTMLDivElement>(null);
  /** Was schon geklebt wurde, der jüngste Name zuletzt. */
  const [rolled, setRolled] = useState<string[]>([]);
  const n = rolled.length;
  const [fresh, setFresh] = useState(false);
  const club = useClubname();
  const sent = club?.sent ?? null;
  // Ganz unten klebt das Original.
  const word = (i: number) => (i === 0 ? 'glied' : rolled[i - 1]!);
  const kleben = useRef<((wurf: number) => void) | null>(null);
  const oben = useRef<HTMLSpanElement>(null);

  usePapier(root, {
    sheets: (el) =>
      [...el.querySelectorAll<HTMLElement>('[data-papier-ersatz]')].map((p, i) => ({
        el: p,
        seed: 23 + i * 13,
        z: i ? 0.003 : 0,
        segments: i ? 96 : undefined,
      })),
    options: () => ({ shade: 0.3 }),
    ready(v, { flat, settle, slap, PX }, neu) {
      const [plakat, ...streifen] = v.blaetter;
      if (!plakat || streifen.length !== LAGEN) return;
      const em = parseFloat(getComputedStyle(oben.current!).fontSize) / 100 / PX;
      // Lage auf dem Plakat, ohne den eigenen Versatz des Streifens.
      const grund = streifen.map((b, i) => {
        const w = wurfVon(i, n);
        const s = w === null ? null : sitz(w);
        return {
          grad: b.angle + ((s?.grad ?? 0) * Math.PI) / 180,
          x: b.home.x - (s?.x ?? 0) * em,
          y: b.home.y + (s?.y ?? 0) * em,
        };
      });
      const lege = (i: number, wurf: number, rang: number) => {
        const b = streifen[i]!;
        const s = sitz(wurf);
        b.angle = grund[i]!.grad - (s.grad * Math.PI) / 180;
        b.home.set(grund[i]!.x + s.x * em, grund[i]!.y - s.y * em, 0.004 + rang * 0.0008);
        b.mesh.renderOrder = b.shadow.renderOrder = 2 + rang;
        // Die Schatten der Lagen dürfen sich nicht zu einem dunklen Rand addieren.
        b.kante(rang === LAGEN ? 0.2 : 0.05);
        flat(b);
      };
      // Alle Lagen eines Stands hinlegen, die älteste ist unsichtbar.
      const stand = (wurf: number) =>
        streifen.forEach((b, i) => {
          const w = wurfVon(i, wurf);
          if (w === null) return b.fade(0);
          lege(i, w, LAGEN - (wurf - w));
          if (wurf - w > 2) b.fade(0);
        });
      flat(plakat);
      stand(n);
      let act: ReturnType<typeof v.play> | null = null;
      const klatsch = (wurf: number, delay = 0) => {
        const b = streifen[wurf % LAGEN]!;
        act = v.play(
          0.72,
          (p) => slap(b, p, sitz(wurf)),
          () => {
            act = null;
            flat(b);
          },
          delay,
        );
      };
      kleben.current = (wurf) => {
        // Wer schnell würfelt, wartet nicht: Der letzte Streifen sitzt sofort.
        if (act) v.stop(act);
        stand(wurf);
        v.reprint(streifen[wurf % LAGEN]!);
        klatsch(wurf);
      };
      const weg = () => void (kleben.current = null);
      if (v.calm || !neu) return weg;

      // Einmal, wenn man ankommt: erst das Plakat, dann der Streifen.
      settle(plakat, 0);
      streifen[n % LAGEN]!.fade(0);
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e?.isIntersecting) return;
          io.disconnect();
          v.play(
            0.85,
            (p) => settle(plakat, p),
            () => flat(plakat),
          );
          klatsch(n, 0.8);
        },
        { threshold: 0.3 },
      );
      io.observe(root.current!);
      return () => {
        io.disconnect();
        weg();
      };
    },
  });

  const lookup = useRef<{ at: number; done: Promise<void> } | null>(null);
  const dice = useRef<string[]>([]);
  const load = useCallback(() => {
    if (lookup.current && Date.now() - lookup.current.at < STALE) return lookup.current.done;
    const done = fetch('/api/clubnamen', { signal: AbortSignal.timeout(WAIT) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(({ names }: { names: string[] }) => names)
      .catch(() => [])
      .then((free) => {
        const list = free.length ? free : words;
        // Alle bekommen dieselbe Liste, aber nicht jeder fängt vorne an.
        const from = Math.floor(Math.random() * list.length);
        dice.current = [...list.slice(from), ...list.slice(0, from)];
        setFresh(free.length > 0);
      });
    lookup.current = { at: Date.now(), done };
    return done;
  }, [words]);

  // Kurz bevor das Plakat ins Bild kommt, damit beim ersten Wurf niemand wartet.
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        void load();
      },
      { rootMargin: '50% 0px' },
    );
    io.observe(root.current!);
    return () => io.disconnect();
  }, [load]);

  // Was oben klebt, schickt das Mailfeld mit.
  const setName = club?.setName;
  const shown = rolled.at(-1);
  useEffect(() => {
    if (shown) setName?.(shown);
  }, [shown, setName]);

  const rolling = useRef(false);
  const roll = async () => {
    if (sent || rolling.current) return;
    rolling.current = true;
    await load();
    rolling.current = false;
    // Reihum, nie zweimal hintereinander derselbe.
    if (dice.current[0] === shown) dice.current.push(dice.current.shift()!);
    const next = dice.current.shift()!;
    dice.current.push(next);
    flushSync(() => setRolled([...rolled, next]));
    if (kleben.current) kleben.current(n + 1);
    // Ohne 3D legt sich der neue Streifen nur kurz an.
    else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      oben.current?.animate(
        [
          { transform: 'translateY(-10px) rotate(-4deg) scale(1.04)', opacity: 0 },
          { opacity: 1, offset: 0.4 },
          {},
        ],
        { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
  };

  return (
    <div className={styles.links}>
      <div ref={root} className={styles.titel} aria-hidden="true">
        <div className={styles.plakat}>
          <div className={styles.bogen} data-poster="" data-papier-ersatz="">
            <span className={styles.zeile}>mit-glied.</span>
            <span className={styles.zeile}>auch ohne-</span>
            <span className={styles.platz} />
            <span className={styles.fuss} data-line="">
              <span>no measure, no pressure.</span>
              <span>small p club</span>
            </span>
            <PaperSkin seed="mit-glied" />
          </div>
          <span className={styles.stapel} data-fest={sent ? '' : undefined} onClick={roll}>
            {Array.from({ length: LAGEN }, (_, i) => {
              const w = wurfVon(i, n);
              const alter = w === null ? LAGEN : n - w;
              const s = sitz(w ?? 0);
              return (
                <span
                  key={i}
                  ref={alter === 0 ? oben : undefined}
                  className={styles.streifen}
                  data-papier-ersatz=""
                  data-weg={alter > 2 ? '' : undefined}
                  style={
                    {
                      '--schief': `${s.grad}deg`,
                      '--x': `${s.x / 100}em`,
                      '--y': `${s.y / 100}em`,
                      zIndex: LAGEN - alter,
                    } as CSSProperties
                  }
                >
                  {w === null ? '' : `${word(w)}.`}
                  <PaperSkin seed={49 + i * 13} sheen={false} />
                </span>
              );
            })}
          </span>
        </div>
        <Buehne className={styles.buehne} />
      </div>
      <div className={styles.wuerfel}>
        {!sent && (
          <button type="button" className={styles.wuerfelKnopf} onClick={roll}>
            {n ? 'nochmal würfeln' : 'name würfeln'}
          </button>
        )}
        <p className={styles.wuerfelText} data-stand={sent?.clubname?.stand} aria-live="polite">
          {sent?.clubname ? (
            <>
              <strong>
                <Clubname name={sent.clubname.name} />
              </strong>{' '}
              {STAND[sent.clubname.stand]}
            </>
          ) : sent || !n ? (
            'drinnen nennt dich keiner beim echten namen.'
          ) : fresh ? (
            'der war eben noch frei. willst du ihn? lass dir den link schicken.'
          ) : (
            'so könntest du bei uns heißen.'
          )}
        </p>
        <p className={styles.nurVorlesen} aria-live="polite">
          {n ? word(n) : ''}
        </p>
      </div>
    </div>
  );
}

/** Der jüngste Wurf, der auf Streifen `i` steht, wenn insgesamt `n` Mal geworfen wurde. */
function wurfVon(i: number, n: number) {
  const wurf = n - ((((n - i) % LAGEN) + LAGEN) % LAGEN);
  return wurf < 0 ? null : wurf;
}

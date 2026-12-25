'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, MotionConfig, motion, useScroll, useTransform } from 'framer-motion';
import { Link } from '@/i18n/navigation';
import { Buehne, usePapier } from '../Papier';
import { random } from '../PaperSkin/papier';
import { caveat } from './fonts';
import { Poster, type PosterTone } from './Poster';
import styles from './Plakat.module.css';

/** Acht Bahnen. `order` sagt, welche über welcher liegt (spaltenweise, wie man klebt). */
const SHEETS: ReadonlyArray<{ tone: PosterTone; tilt: number; order: number }> = [
  { tone: 'act', tilt: -0.6, order: 0 },
  { tone: 'paper', tilt: 0.4, order: 2 },
  { tone: 'act', tilt: 0.3, order: 4 },
  { tone: 'paper', tilt: -0.5, order: 6 },
  { tone: 'paper', tilt: 0.5, order: 1 },
  { tone: 'act', tilt: -0.3, order: 3 },
  { tone: 'paper', tilt: 0.2, order: 5 },
  { tone: 'act', tilt: -0.4, order: 7 },
];

const EASE = [0.16, 1, 0.3, 1] as const;

/** Was unter jeder Bahn klebt. Wer abreißt, findet die nächste Zeile der Kampagne. */
const UNDER: ReadonlyArray<string> = [
  'hör auf zu messen.',
  'hier wird nur der kleister steif.',
  'kein lineal. nirgends.',
  'du bist gut so.',
  'auch ohne-glied.',
  'der druck kommt aus dem vergleich.',
  'wir messen euch nicht.',
  'mit-glied werden. kostenlos.',
];

/**
 * Diese Bahn reißt einmal von selbst ab und zeigt damit, dass es geht. Sie fällt
 * neben der Überschrift herunter, am Handy hinter dem Mann.
 */
const VORMACHEN = 1;
/** So lange steht erst alles still, damit man den Satz lesen kann. */
const RUHE = 2200;

/** Das Wandfoto in 24 Pixeln, damit die Plakate nie vor Schwarz hängen. */
const WAND_KLEIN =
  'data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAAAQBACdASoYAA0APt1cp0yopSOiMAgBEBuJZgCdABulMZiLJn8Vw1kHAAD+76hkGjrRMN24Pj+IBB8ZwpjRIOa+3nLQOfOvsR1Cd/OCkbrl7sZJKhweFtwUxM4AMmtlruk/m/XyP8FKdTzwjhWbr35Xt/Q8zzi4wUA/lghpNel0i9bcPOZuIt5tpHyoAA==';

/** Einmal je Besuch. Merkt es sich gleich, ohne Speicher gilt jedes Laden als erstes Mal. */
function schonGezeigt() {
  try {
    const da = sessionStorage.getItem('smallp-abriss') !== null;
    sessionStorage.setItem('smallp-abriss', '1');
    return da;
  } catch {
    return false;
  }
}

type Side = 1 | -1;

/** Was die Papierbühne mit einer Bahn machen kann. Fehlt, solange nur das HTML da ist. */
interface Griff {
  /** Zieht an der Ecke, `d` in CSS-Pixeln. */
  pull(i: number, side: Side, d: number): void;
  /** Loslassen. Weit genug gezogen reißt die Bahn ab, sonst legt sie sich wieder an. */
  drop(i: number, speed: number): void;
  rest(i: number): void;
  rip(i: number, side: Side, dur?: number): void;
}

/** Ohne 3D: Die Bahn fällt von einer Ecke aus ab, wie Papier, das nur noch oben hält. */
function tearMotion(i: number) {
  const dir = i % 2 ? 1 : -1;
  return {
    rotate: [0, dir * 3, dir * 14, dir * 28],
    rotateX: [0, 12, 28, 46],
    y: ['0%', '3%', '120%', '340%'],
    x: ['0%', '0%', `${dir * 10}%`, `${dir * 22}%`],
    opacity: [1, 1, 1, 0],
    transition: { duration: 1.25, times: [0, 0.2, 0.62, 1], ease: [0.5, 0, 0.75, 0.3] as const },
  };
}

/**
 * Hero „Plakatnacht": eine Wand bei Nacht, Bahn für Bahn wird gekleistert,
 * davor der Mann mit dem Pinsel. Die Plakate sind echtes HTML, darüber legt
 * sich die 3D-Fassung (`usePapier`).
 *
 * Bewegung: Alles hängt sofort. Nach kurzer Ruhe reißt eine Bahn von selbst ab,
 * einmal je Besuch, dann sagt ein Klebestreifen, dass man es auch darf. Ziehen
 * löst die Bahn von der Ecke aus, weit genug gezogen oder angetippt reißt sie
 * ab. Oben bleibt ein Rest hängen, darunter steht die nächste Zeile. Hat man
 * verstanden, geht der Hinweis weg. Reduced Motion: nichts reißt von selbst, ein
 * Tipp nimmt die Bahn ohne Bewegung weg.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [torn, setTorn] = useState<ReadonlySet<number>>(new Set());
  const wall = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<string | null>(null);
  // Sobald jemand selbst anfasst oder der Hinweis da ist, reißt nichts mehr von allein.
  const vorbei = useRef(false);
  const hinweis = (text: string) => {
    vorbei.current = true;
    setHint(text);
  };
  // Wie viele Bahnen hängen, entscheidet das CSS (acht am Rechner, sechs am Handy).
  useEffect(() => {
    if (!torn.size || !wall.current) return;
    const hanging = [...wall.current.querySelectorAll<HTMLElement>('[data-sheet]')].filter((el) => el.offsetParent !== null);
    if (hanging.every((el) => el.dataset.torn)) setHint('so. aufgeräumt.');
  }, [torn]);
  // Kommt kein 3D oder ist weniger Bewegung gewünscht, bleibt es beim Hinweis.
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => !vorbei.current && !griff.current && hinweis('reiß ruhig eins ab.'), calm ? 0 : 7000);
    return () => clearTimeout(t);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const manY = useTransform(scrollYProgress, [0, 1], [0, 140]);
  // Der Beitritts-Knopf tritt zurück, bevor er unter die Nav-Pille „mit-glied“ rutscht.
  const ctaOpacity = useTransform(scrollYProgress, [0.15, 0.4], [1, 0]);

  const griff = useRef<Griff | null>(null);
  const hand = useRef<{ i: number; side: Side; x: number; y: number; d: number; t: number; speed: number } | null>(null);
  const pulled = useRef(false);
  const keys = useRef<{ i: number; front: boolean }[]>([]);
  const tear = (i: number) => setTorn((prev) => new Set(prev).add(i));

  usePapier(ref, {
    sheets(el) {
      keys.current = [];
      return [...el.querySelectorAll<HTMLElement>('[data-sheet]')]
        .filter((slot) => slot.offsetParent !== null)
        .flatMap((slot) => {
          const i = Number(slot.dataset.sheet);
          const order = SHEETS[i]!.order;
          return [...slot.querySelectorAll<HTMLElement>('[data-papier-ersatz]')].map((p) => {
            const front = p.dataset.papierErsatz === 'vorn';
            keys.current.push({ i, front });
            return {
              el: p,
              seed: (front ? 3 : 41) + i * 5,
              z: (front ? 0.004 : 0) + order * 0.0003,
              // Bahn an Bahn: Der Nachbar bekommt nur einen Hauch Schatten.
              edge: 0.3,
              segments: 72,
            };
          });
        });
    },
    options: (el) => ({
      // Die Ziegel auf dem Foto sind so hoch wie 1,55 % der Bildschirmbreite.
      tile: (1.5 * Math.min(24, Math.max(14, el.clientWidth * 0.0155))) / 35.6,
      shade: 0.5,
    }),
    ready(v, { flat, tug, span45, strip, easeOut }) {
      const front = new Map(
        keys.current.flatMap((k, n) => (k.front ? [[k.i, v.blaetter[n]!] as const] : [])),
      );
      v.blaetter.forEach(flat);
      const at = new Map<number, { side: Side; loose: number; act?: ReturnType<typeof v.play> }>();
      const grab = (i: number, side: Side) => {
        const b = front.get(i);
        if (!b) return;
        let s = at.get(i);
        if (!s) at.set(i, (s = { side, loose: 0 }));
        v.stop(s.act);
        // Die Reißkante steht vom ersten Zug an fest, sichtbar wird sie erst mit der Ablösekante.
        if (!b.rest) {
          const rnd = random(i * 13 + 7);
          v.split(b, b.h * (0.09 + rnd() * 0.15), side * (0.05 + rnd() * 0.1), (rnd() - 0.5) * 0.05);
        }
        return { b, s };
      };
      const rest = (i: number) => {
        const it = grab(i, at.get(i)?.side ?? 1);
        if (!it) return;
        const { b, s } = it;
        const from = s.loose;
        s.act = v.play(0.3, (p) => {
          s.loose = from * (1 - easeOut(p));
          tug(b, s.side, s.loose);
        });
      };
      const rip = (i: number, side: Side, dur = 1.15) => {
        const it = grab(i, side);
        if (!it) return;
        const { b, s } = it;
        // Hängt noch etwas vom letzten Zug lose, reißt es dort weiter.
        const from = s.loose;
        const dir = from > 0.01 ? s.side : side;
        front.delete(i);
        const floor = v.H / 2 + b.home.y + b.h;
        v.play(dur, (p) => strip(b, p, { side: dir, von: 'unten', floor, from }), () => b.fade(0));
        tear(i);
      };
      griff.current = {
        rest,
        rip,
        pull(i, side, d) {
          const it = grab(i, side);
          if (!it) return;
          it.s.side = side;
          it.s.loose = Math.min((d / 380) * 0.9, span45(it.b) * 0.8);
          tug(it.b, side, it.s.loose);
          v.touch();
        },
        drop(i, speed) {
          const b = front.get(i);
          const s = at.get(i);
          if (!b || !s) return;
          if (s.loose > span45(b) * 0.42 || speed > 0.9) rip(i, s.side);
          else rest(i);
        },
      };
      // Einmal vormachen, aber nur, wenn gerade jemand hinsieht und noch nichts angefasst hat.
      const los = setTimeout(() => {
        if (vorbei.current) return;
        const oben = ref.current!.getBoundingClientRect().top;
        const zuschauer = !document.hidden && oben > -0.25 * window.innerHeight;
        if (v.calm || !zuschauer || schonGezeigt()) return hinweis('reiß ruhig eins ab.');
        vorbei.current = true;
        rip(VORMACHEN, 1, 1.5);
        nach = window.setTimeout(() => setHint((h) => h ?? 'reiß ruhig auch eins ab.'), 1900);
      }, RUHE);
      let nach = 0;
      return () => {
        clearTimeout(los);
        clearTimeout(nach);
        griff.current = null;
      };
    },
  });

  const sideOf = (e: PointerEvent<HTMLElement>): Side => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX > r.left + r.width / 2 ? 1 : -1;
  };
  // Ziehen geht mit Maus und Stift. Der Finger scrollt, ein Tipp reißt ab.
  const slotEvents = (i: number) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      pulled.current = false;
      if (e.pointerType === 'touch' || e.button !== 0 || !griff.current || torn.has(i)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      hand.current = { i, side: sideOf(e), x: e.clientX, y: e.clientY, d: 0, t: e.timeStamp, speed: 0 };
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const h = hand.current;
      if (!h || h.i !== i) return;
      const d = Math.hypot(e.clientX - h.x, e.clientY - h.y);
      if (d < 5 && !pulled.current) return;
      pulled.current = vorbei.current = true;
      const dt = Math.max(1, e.timeStamp - h.t);
      h.speed = h.speed * 0.6 + ((d - h.d) / dt) * 0.4;
      h.d = d;
      h.t = e.timeStamp;
      griff.current?.pull(i, h.side, d);
    },
    onPointerUp() {
      const h = hand.current;
      hand.current = null;
      if (!h || !pulled.current) return;
      setHint(null);
      griff.current?.drop(i, h.speed);
    },
    onPointerCancel() {
      hand.current = null;
      if (pulled.current) griff.current?.rest(i);
    },
    onClick(e: React.MouseEvent<HTMLElement>) {
      if (pulled.current || torn.has(i)) return;
      const r = e.currentTarget.getBoundingClientRect();
      vorbei.current = true;
      setHint(null);
      if (griff.current) griff.current.rip(i, e.clientX > r.left + r.width / 2 ? 1 : -1);
      else tear(i);
    },
  });

  return (
    <section ref={ref} className={styles.hero} aria-labelledby="plakat-h1">
      <div className={styles.heroWall}>
        <Image
          src="/imagery/plakat/wall-night.webp"
          alt=""
          fill
          priority
          placeholder="blur"
          blurDataURL={WAND_KLEIN}
          sizes="100vw"
          className={styles.cover}
        />
      </div>

      {/* Die Bahnen sind Deko (aria-hidden). Abreißen ist ein Spiel für Zeiger
          und Finger, der Inhalt darunter steht genauso auf /club. */}
      <div ref={wall} className={`${styles.heroSheets} ${caveat.variable}`} aria-hidden="true">
        {SHEETS.map((s, i) => (
          <div
            key={i}
            className={styles.sheetSlot}
            data-sheet={i}
            data-torn={torn.has(i) || undefined}
            {...slotEvents(i)}
          >
            {/* Darunter: die ältere Bahn mit einer anderen Zeile. Dunkel, damit sie sich von jeder Nachbarbahn
                abhebt, und deckungsgleich, damit vor dem Reißen nichts hervorsieht. */}
            <Poster tone="deep" tilt={s.tilt} className={`${styles.sheet} ${styles.sheetUnder}`} seed={i + 17} ersatz="unten">
              <span className={styles.sheetUnderText}>{UNDER[i]}</span>
              <span className={styles.sheetFoot} data-line="">
                <span>small p club</span>
                <span>smallp.club</span>
              </span>
            </Poster>
            {!torn.has(i) && (
              <div className={styles.sheetFront}>
                <FrontPoster tone={s.tone} tilt={s.tilt} i={i} />
              </div>
            )}
          </div>
        ))}
      </div>
      <Buehne className={styles.heroBuehne} />

      <motion.div
        className={styles.heroMan}
        style={{ y: manY }}
        aria-hidden="true"
      >
        <Image
          src="/imagery/plakat/man.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 760px) 60vw, 30vw"
          className={styles.contain}
        />
      </motion.div>

      <div className={styles.heroScrim} aria-hidden="true" />

      {/* Abgerissene Bahnen fallen hinter dem Mann herunter, vor der Wand. */}
      <MotionConfig reducedMotion="user">
        <div className={`${styles.heroSheets} ${styles.heroFall} ${caveat.variable}`} aria-hidden="true">
          {SHEETS.map((s, i) => (
            <div key={i} className={styles.sheetSlot} data-papier-ersatz="">
              {torn.has(i) && (
                <motion.div className={styles.sheetFront} animate={tearMotion(i)}>
                  <FrontPoster tone={s.tone} tilt={s.tilt} i={i} />
                </motion.div>
              )}
            </div>
          ))}
          {/* Über dem Papier, damit keine Bahn den Satz anschneidet */}
          <AnimatePresence mode="wait">
            {hint && (
              <motion.span
                className={styles.tearHint}
                key={hint}
                initial={{ opacity: 0, rotate: -8, y: 8 }}
                animate={{ opacity: 1, rotate: -4, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                {hint}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>

      {/* Der wichtigste Satz der Seite: steht im ersten Bild, blendet nicht ein. */}
      <div className={styles.heroFoot}>
        <div className={styles.heroSay}>
          <h1 id="plakat-h1" className={styles.heroTitle}>
            ja, wir reden hier über penisse.
          </h1>
          <p className={styles.heroLine}>
            ein club für alle, die beim längenvergleich nicht mehr mitmachen. kostenlos, und wie du
            wirklich heißt, fragen wir nicht.
          </p>
        </div>
        <motion.div className={styles.heroActions} style={{ opacity: ctaOpacity }}>
          <a href="#beitritt" className={styles.pillAct}>
            mit-glied werden
          </a>
          <Link href="/normal" className={styles.heroMore}>
            bin ich normal?
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

function FrontPoster({ tone, tilt, i }: { tone: PosterTone; tilt: number; i: number }) {
  return (
    <Poster tone={tone} tilt={tilt} className={styles.sheet} seed={i} ersatz="vorn">
      <span className={styles.sheetText}>
        no measure,
        <br />
        no pressure.
      </span>
      <span className={styles.sheetFoot} data-line="">
        <span>small p club</span>
        <span>smallp.club</span>
      </span>
    </Poster>
  );
}

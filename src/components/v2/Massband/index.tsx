'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { LinkButton } from '@/components/primitives/LinkButton';
import { PaperSkin } from '../PaperSkin';
import styles from './Massband.module.css';

/* Physik, alles in CSS-Pixeln und Sekunden. */
const REST_PX = 12; // sichtbare Zunge im Ruhezustand
const REST_ANGLE = Math.PI / 2; // Band hängt nach unten
const FOLLOW_K = 620; // Feder zwischen Finger und Lasche
const FOLLOW_C = 2 * Math.sqrt(FOLLOW_K) * 0.82;
const REWIND_ACCEL = 9000; // Rückzug beschleunigt bis zum Klack
const SETTLE_K = 160;
const SETTLE_C = 2 * Math.sqrt(SETTLE_K) * 0.55; // pendelt kurz aus
const COIL_MAX = 25; // Radius des vollen Wickels (Gehäuse = 100)
const COIL_MIN = 9;

const PRINT = 'no measure, no pressure.';

const IDLE_LINE = 'dafür hängt hier ein maßband. zieh mal an der lasche.';
const TAP_LINE = "ziehen, nicht drücken. aber gut, dass du's versuchst.";
const SNAP_LINE = 'aua. das band hat keine lust mehr. verständlich.';
/** Was beim Ziehen kommt, je nachdem, wie viel vom Band draußen ist (0 bis 1). */
const PULL_LINES: [bis: number, satz: string][] = [
  [0.3, 'nur zu.'],
  [0.7, 'zahlen stehen da keine drauf.'],
  [1, 'da kommt auch keine mehr.'],
];
const RELEASE_LINES = [
  'und? loslassen fühlt sich besser an.',
  'nochmal. klar. wir zählen nicht mit.',
  'das band kommt immer zurück. halten musst du es nicht.',
  'kannst du ewig machen. es steht immer dasselbe drauf.',
] as const;

type Mode = 'rest' | 'drag' | 'rewind' | 'settle' | 'nudge';

type Geometry = {
  /** Länge, ab der das Band von selbst zurückspringt */
  max: number;
  tapeW: number;
  spoolPx: number;
};

function computeGeometry(housing: HTMLElement | null): Geometry {
  const h = housing?.getBoundingClientRect().height ?? 160;
  return {
    max: Math.min(900, Math.hypot(window.innerWidth, window.innerHeight) * 0.62),
    tapeW: Math.min(44, Math.max(26, h * 0.19)),
    spoolPx: Math.max(10, h * 0.16),
  };
}

/**
 * Massband — die 404.
 *
 * Die Null in „404“ ist ein Maßband. Auf dem Band stehen keine Zahlen, sondern unser Satz.
 * Wer loslässt, dem schnalzt es zurück.
 *
 * Bedienung: Maus, Finger und Tastatur (Pfeiltasten ziehen, Enter, Leertaste oder Esc lassen
 * los). Bei reduzierter Bewegung kein Anstupsen und Rückzug ohne Animation.
 */
export function Massband() {
  const reducedMotion = useReducedMotion() ?? false;
  const uid = useId().replace(/:/g, '');
  const id = (n: string) => `massband-${n}-${uid}`;

  const rootRef = useRef<HTMLElement>(null);
  const housingRef = useRef<HTMLSpanElement>(null);
  const spoolRef = useRef<SVGGElement>(null);
  const tapeRef = useRef<SVGGElement>(null);
  const clipRectRef = useRef<SVGRectElement>(null);
  const bandRef = useRef<SVGRectElement>(null);
  const marksRef = useRef<SVGGElement>(null);
  const hookRef = useRef<SVGGElement>(null);
  const coilRef = useRef<SVGCircleElement>(null);
  const mouthRef = useRef<SVGRectElement>(null);
  const tabRef = useRef<HTMLDivElement>(null);

  const rafRef = useRef<number | null>(null);
  const geoRef = useRef<Geometry>({ max: 600, tapeW: 34, spoolPx: 24 });
  const interactedRef = useRef(false);
  const releaseCountRef = useRef(0);
  const lineRef = useRef('');
  const sim = useRef({
    mode: 'rest' as Mode,
    /** Lasche relativ zur Mitte des Gehäuses */
    hx: 0,
    hy: REST_PX,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: REST_PX,
    len: REST_PX,
    ang: REST_ANGLE,
    angVel: 0,
    speed: 0,
    offX: 0,
    offY: 0,
    nudgeT: 0,
    maxLen: 0,
    lastTs: 0,
    keyboardAng: null as number | null,
  });

  const [mounted, setMounted] = useState(false);
  const [geo, setGeo] = useState<Geometry>(geoRef.current);
  const [dragging, setDragging] = useState(false);
  const [share, setShare] = useState(0);
  const [voice, setVoice] = useState(IDLE_LINE);

  /** Mitte und Radius des Gehäuses, gerechnet ab der linken oberen Ecke der Seite.
   *  Das Band liegt in derselben Fläche, deshalb scrollt es von selbst mit. */
  const hubPoint = useCallback(() => {
    const el = housingRef.current;
    const root = rootRef.current;
    if (!el || !root) return { x: 0, y: 0, r: 0 };
    const b = el.getBoundingClientRect();
    const o = root.getBoundingClientRect();
    return {
      x: b.left - o.left + b.width / 2,
      y: b.top - o.top + b.height / 2,
      r: b.height * 0.465,
    };
  }, []);

  const paint = useCallback(() => {
    const s = sim.current;
    const { max, spoolPx } = geoRef.current;
    const hub = hubPoint();
    // Das Band tritt immer in Zugrichtung aus, damit es am Gehäuse nicht abknickt.
    const x = hub.x + Math.cos(s.ang) * hub.r;
    const y = hub.y + Math.sin(s.ang) * hub.r;
    const deg = (s.ang * 180) / Math.PI;
    const len = s.len;
    mouthRef.current?.setAttribute('transform', `rotate(${deg - 90} 50 50)`);
    tapeRef.current?.setAttribute('transform', `translate(${x} ${y}) rotate(${deg})`);
    // Nach links gezogen stünde der Satz auf dem Kopf.
    if (tapeRef.current) tapeRef.current.dataset.flip = String(Math.cos(s.ang) < -0.02);
    clipRectRef.current?.setAttribute('width', String(len));
    bandRef.current?.setAttribute('width', String(len));
    marksRef.current?.setAttribute('transform', `translate(${len} 0)`);
    hookRef.current?.setAttribute('transform', `translate(${len} 0)`);
    spoolRef.current?.setAttribute(
      'transform',
      `rotate(${((len - REST_PX) / spoolPx) * (180 / Math.PI)} 50 50)`,
    );
    // Der Wickel im Gehäuse wird beim Ziehen dünner.
    const used = Math.min(1, Math.max(0, (len - REST_PX) / max));
    coilRef.current?.setAttribute(
      'r',
      (COIL_MAX - (COIL_MAX - COIL_MIN) * Math.sqrt(used)).toFixed(2),
    );
    tabRef.current?.style.setProperty('--hook-x', `${x + Math.cos(s.ang) * len}px`);
    tabRef.current?.style.setProperty('--hook-y', `${y + Math.sin(s.ang) * len}px`);

    if (s.mode === 'drag' && s.maxLen > REST_PX * 2) {
      const line = PULL_LINES.find(([bis]) => used <= bis)![1];
      if (line !== lineRef.current) {
        lineRef.current = line;
        setVoice(line);
        setShare(Math.round(used * 100));
      }
    }
  }, [hubPoint]);

  const klack = useCallback(() => {
    if (reducedMotion) return;
    housingRef.current?.animate(
      [
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: 'translateY(4%) rotate(-5deg)' },
        { transform: 'translateY(-1%) rotate(1.5deg)' },
        { transform: 'translateY(0) rotate(0deg)' },
      ],
      { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    navigator.vibrate?.(12);
  }, [reducedMotion]);

  const step = useCallback(
    (ts: number) => {
      const s = sim.current;
      const dt = Math.min(1 / 30, s.lastTs ? (ts - s.lastTs) / 1000 : 1 / 60);
      s.lastTs = ts;

      if (s.mode === 'drag') {
        s.vx += (FOLLOW_K * (s.tx - s.hx) - FOLLOW_C * s.vx) * dt;
        s.vy += (FOLLOW_K * (s.ty - s.hy) - FOLLOW_C * s.vy) * dt;
        s.hx += s.vx * dt;
        s.hy += s.vy * dt;
        const r = hubPoint().r;
        const dist = Math.hypot(s.hx, s.hy);
        if (dist < r + REST_PX) {
          const a = dist > 0.01 ? Math.atan2(s.hy, s.hx) : REST_ANGLE;
          s.hx = Math.cos(a) * (r + REST_PX);
          s.hy = Math.sin(a) * (r + REST_PX);
        }
        s.len = Math.max(REST_PX, Math.hypot(s.hx, s.hy) - r);
        s.ang = Math.atan2(s.hy, s.hx);
        s.maxLen = Math.max(s.maxLen, s.len);
      } else if (s.mode === 'rewind') {
        s.speed += REWIND_ACCEL * dt;
        s.len -= s.speed * dt;
        if (s.len <= REST_PX) {
          s.len = REST_PX;
          s.speed = 0;
          s.angVel = 0;
          s.mode = 'settle';
          klack();
        }
      } else if (s.mode === 'settle') {
        const d = REST_ANGLE - s.ang;
        const diff = Math.atan2(Math.sin(d), Math.cos(d));
        s.angVel += (SETTLE_K * diff - SETTLE_C * s.angVel) * dt;
        s.ang += s.angVel * dt;
        if (Math.abs(diff) < 0.002 && Math.abs(s.angVel) < 0.02) {
          s.ang = REST_ANGLE;
          s.mode = 'rest';
        }
      } else if (s.mode === 'nudge') {
        s.nudgeT += dt;
        const t = Math.min(1, s.nudgeT / 0.6);
        s.len = REST_PX + 26 * Math.sin(Math.PI * t) ** 2;
        s.ang = REST_ANGLE + 0.12 * Math.sin(Math.PI * 2 * t);
        if (t >= 1) {
          s.len = REST_PX;
          s.ang = REST_ANGLE;
          s.mode = 'rest';
        }
      }

      if (s.mode !== 'drag') {
        const r = hubPoint().r;
        s.hx = Math.cos(s.ang) * (r + s.len);
        s.hy = Math.sin(s.ang) * (r + s.len);
      }

      paint();

      if (s.mode === 'rest') {
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    },
    [hubPoint, klack, paint],
  );

  const run = useCallback(() => {
    if (rafRef.current !== null) return;
    sim.current.lastTs = 0;
    rafRef.current = requestAnimationFrame(step);
  }, [step]);

  const startDrag = useCallback(() => {
    const s = sim.current;
    s.mode = 'drag';
    s.vx = 0;
    s.vy = 0;
    s.maxLen = s.len;
    s.keyboardAng = null;
    lineRef.current = '';
    interactedRef.current = true;
    setDragging(true);
    run();
  }, [run]);

  const release = useCallback(
    (snap = false) => {
      const s = sim.current;
      if (s.mode !== 'drag') return;
      setDragging(false);
      setShare(0);
      if (snap) setVoice(SNAP_LINE);
      else if (s.maxLen < REST_PX * 3) setVoice(TAP_LINE);
      else {
        const i = Math.min(releaseCountRef.current++, RELEASE_LINES.length - 1);
        setVoice(RELEASE_LINES[i]!);
      }
      if (reducedMotion) {
        s.len = REST_PX;
        s.ang = REST_ANGLE;
        s.mode = 'rest';
        paint();
        return;
      }
      s.mode = 'rewind';
      s.speed = 0;
      run();
    },
    [paint, reducedMotion, run],
  );

  const setTarget = useCallback(
    (x: number, y: number) => {
      const s = sim.current;
      const r = hubPoint().r;
      const dist = Math.hypot(x, y);
      if (dist - r >= geoRef.current.max) {
        release(true);
        return;
      }
      const a = dist > 0.01 ? Math.atan2(y, x) : s.ang;
      const d = Math.max(r + REST_PX, dist);
      s.tx = Math.cos(a) * d;
      s.ty = Math.sin(a) * d;
    },
    [hubPoint, release],
  );

  /** Zeiger, gerechnet ab der Mitte des Gehäuses. */
  const fromHub = (e: ReactPointerEvent) => {
    const o = rootRef.current!.getBoundingClientRect();
    const hub = hubPoint();
    return { x: e.clientX - o.left - hub.x, y: e.clientY - o.top - hub.y };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = sim.current;
    const r = hubPoint().r;
    s.hx = Math.cos(s.ang) * (r + s.len);
    s.hy = Math.sin(s.ang) * (r + s.len);
    const p = fromHub(e);
    s.offX = p.x - s.hx;
    s.offY = p.y - s.hy;
    s.tx = s.hx;
    s.ty = s.hy;
    startDrag();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (s.mode !== 'drag') return;
    const p = fromHub(e);
    setTarget(p.x - s.offX, p.y - s.offY);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const s = sim.current;
    const longer = e.key === 'ArrowRight' || e.key === 'ArrowUp';
    const shorter = e.key === 'ArrowLeft' || e.key === 'ArrowDown';
    if (longer || shorter) {
      e.preventDefault();
      if (s.mode !== 'drag') {
        startDrag();
        // Richtung: dahin, wo am meisten Platz ist.
        const hub = hubPoint();
        const root = rootRef.current!;
        s.keyboardAng = Math.atan2(root.clientHeight - hub.y, root.clientWidth - 24 - hub.x);
        s.tx = s.hx;
        s.ty = s.hy;
      }
      const a = s.keyboardAng ?? Math.atan2(s.ty, s.tx);
      const delta = (geoRef.current.max / (e.shiftKey ? 5 : 16)) * (longer ? 1 : -1);
      const next = Math.max(hubPoint().r + REST_PX, Math.hypot(s.tx, s.ty) + delta);
      setTarget(Math.cos(a) * next, Math.sin(a) * next);
      return;
    }
    if (['Enter', ' ', 'Escape', 'Home'].includes(e.key) && s.mode === 'drag') {
      e.preventDefault();
      release();
    }
  };

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    const update = () => {
      geoRef.current = computeGeometry(housingRef.current);
      setGeo(geoRef.current);
      paint();
    };
    update();
    // Größe des Gehäuses ändert sich mit dem Fenster und beim Laden der Schrift.
    const ro = new ResizeObserver(update);
    if (rootRef.current) ro.observe(rootRef.current);
    if (housingRef.current) ro.observe(housingRef.current);
    return () => ro.disconnect();
  }, [mounted, paint]);

  // Ein Mal anstupsen, damit man die Lasche findet.
  useEffect(() => {
    if (!mounted || reducedMotion) return;
    const t = window.setTimeout(() => {
      const s = sim.current;
      if (interactedRef.current || s.mode !== 'rest') return;
      s.mode = 'nudge';
      s.nudgeT = 0;
      run();
    }, 1400);
    return () => window.clearTimeout(t);
  }, [mounted, reducedMotion, run]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const { max, tapeW } = geo;
  const long = max + REST_PX + 40;
  const font = tapeW * 0.52;
  const textW = font * 12.4;
  const stepW = textW + font * 2.2;
  const prints = Array.from(
    { length: Math.ceil(long / stepW) + 1 },
    (_, i) => -(i + 1) * stepW + font,
  );

  return (
    <main
      id="main-content"
      ref={rootRef}
      className={styles.root}
      data-grund=""
      data-dragging={dragging || undefined}
    >
      <div className={styles.inner}>
        <div className={styles.poster} data-poster="">
          <div className={styles.glyphs} aria-hidden="true">
            <span>4</span>
            <span className={styles.gap} />
            <span>4</span>
          </div>
          <p className={styles.foot} data-line="" aria-hidden="true">
            <span>seite nicht gefunden</span>
            <span>small p club</span>
          </p>
          <PaperSkin seed="404" />
          <span className={styles.housing} ref={housingRef} aria-hidden="true">
            <svg viewBox="0 0 100 100" focusable="false">
              <defs>
                <path
                  id={id('rand')}
                  d="M50,50 m-33.6,0 a33.6,33.6 0 1,1 67.2,0 a33.6,33.6 0 1,1 -67.2,0"
                />
                <radialGradient id={id('gummi')} cx="0.36" cy="0.3" r="0.8">
                  <stop offset="0" stopColor="#3a4442" />
                  <stop offset="0.55" stopColor="#1a2020" />
                  <stop offset="1" stopColor="#0a0d0d" />
                </radialGradient>
                <radialGradient id={id('schale')} cx="0.34" cy="0.26" r="0.95">
                  <stop offset="0" stopColor="#a6eccf" />
                  <stop offset="0.45" stopColor="#7bdcb5" />
                  <stop offset="1" stopColor="#4bae88" />
                </radialGradient>
                <radialGradient id={id('mulde')} cx="0.6" cy="0.68" r="0.75">
                  <stop offset="0" stopColor="#2a7071" />
                  <stop offset="1" stopColor="#123b3c" />
                </radialGradient>
                <linearGradient id={id('glanz')} x1="0" y1="0" x2="0.6" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
                  <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="46.5" fill={`url(#${id('gummi')})`} />
              <circle cx="50" cy="50" r="42.4" fill={`url(#${id('schale')})`} />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={`url(#${id('glanz')})`}
                strokeWidth="0.9"
              />
              <circle cx="50" cy="50" r="27.5" fill={`url(#${id('mulde')})`} />
              <circle
                cx="50"
                cy="50"
                r="27.5"
                fill="none"
                stroke="#0b2829"
                strokeOpacity="0.5"
                strokeWidth="0.8"
              />
              <circle ref={coilRef} className={styles.coil} cx="50" cy="50" r={COIL_MAX} />
              <g ref={spoolRef}>
                <text className={styles.caseText}>
                  <textPath href={`#${id('rand')}`} textLength="209" lengthAdjust="spacing">
                    no measure, no pressure · no measure, no pressure ·
                  </textPath>
                </text>
                <circle cx="50" cy="50" r="6.4" fill={`url(#${id('gummi')})`} />
                <rect x="46.4" y="49.2" width="7.2" height="1.6" rx="0.8" fill="#6d7a77" />
              </g>
              <rect
                ref={mouthRef}
                x="36"
                y="93.4"
                width="28"
                height="4.8"
                rx="1.6"
                fill="#050707"
              />
            </svg>
          </span>
        </div>

        <div className={styles.say}>
          <h1 className={styles.title}>diese seite gibt&apos;s nicht.</h1>
          <p className={styles.voice} aria-live="polite">
            {voice}
          </p>
          <div className={styles.actions}>
            <LinkButton href="/" variant="accent">
              zur startseite
            </LinkButton>
            <LinkButton href="/mythen" variant="ghost">
              zu den mythen
            </LinkButton>
          </div>
        </div>
      </div>

      {mounted && (
        <>
          <svg className={styles.overlay} aria-hidden="true" focusable="false">
            <defs>
              <clipPath id={id('clip')}>
                <rect ref={clipRectRef} x="0" y={-tapeW / 2} width={REST_PX} height={tapeW} />
              </clipPath>
              {/* Das Band ist gewölbt: Licht oben, Schatten unten */}
              <linearGradient id={id('band')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e9e4d6" />
                <stop offset="0.22" stopColor="#fbf8ee" />
                <stop offset="0.7" stopColor="#efe9da" />
                <stop offset="1" stopColor="#cfc8b6" />
              </linearGradient>
              <linearGradient id={id('blech')} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#8f9896" />
                <stop offset="0.45" stopColor="#e4e9e7" />
                <stop offset="1" stopColor="#7d8785" />
              </linearGradient>
            </defs>
            <g ref={tapeRef} className={styles.tape}>
              <g clipPath={`url(#${id('clip')})`}>
                <rect
                  ref={bandRef}
                  x="0"
                  y={-tapeW / 2}
                  width={REST_PX}
                  height={tapeW}
                  fill={`url(#${id('band')})`}
                />
                <g ref={marksRef} className={styles.print} fontSize={font}>
                  {[-tapeW / 2 + 2.5, tapeW / 2 - 4].map((y) => (
                    <rect key={y} x={-long} y={y} width={long} height="1.5" />
                  ))}
                  <g className={styles.printHin}>
                    {prints.map((x) => (
                      <text key={x} x={x} y="0" textLength={textW}>
                        {PRINT}
                      </text>
                    ))}
                  </g>
                  <g className={styles.printHer}>
                    {prints.map((x) => (
                      <text
                        key={x}
                        x={x}
                        y="0"
                        textLength={textW}
                        transform={`rotate(180 ${x + textW / 2} 0)`}
                      >
                        {PRINT}
                      </text>
                    ))}
                  </g>
                </g>
              </g>
              <g ref={hookRef} transform={`translate(${REST_PX} 0)`}>
                <rect
                  x={-9}
                  y={-tapeW / 2 - 0.5}
                  width="10"
                  height={tapeW + 1}
                  rx="1.2"
                  fill={`url(#${id('blech')})`}
                />
                <circle cx={-4.5} cy={-tapeW * 0.24} r="1.5" fill="#5f6a68" />
                <circle cx={-4.5} cy={tapeW * 0.24} r="1.5" fill="#5f6a68" />
                <rect
                  x="0"
                  y={-tapeW / 2 - 6}
                  width="5"
                  height={tapeW + 12}
                  rx="1.8"
                  fill={`url(#${id('blech')})`}
                />
              </g>
            </g>
          </svg>

          <div
            ref={tabRef}
            className={styles.tab}
            role="slider"
            tabIndex={0}
            aria-label="maßband herausziehen"
            aria-describedby={id('hint')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={share}
            aria-valuetext={share === 0 ? 'eingerollt' : voice}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => release()}
            onPointerCancel={() => release()}
            onLostPointerCapture={() => release()}
            onKeyDown={onKeyDown}
            onBlur={() => release()}
          />
          <span id={id('hint')} className={styles.srOnly}>
            mit den pfeiltasten herausziehen, enter oder escape lässt los.
          </span>
        </>
      )}
    </main>
  );
}

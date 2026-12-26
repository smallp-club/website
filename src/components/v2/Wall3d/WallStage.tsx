'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { anton } from '../Plakat/fonts';
import { Sheet } from './Sheet';
import type { Look } from './look';
import { middle, posterAt } from './plan';
import type { SceneFactory } from './stage';
import type { PosterChapter } from './types';
import styles from './WallStage.module.css';

type Mode = 'load' | '3d' | 'list';
type Tilt = 'none' | 'ask' | 'on' | 'blocked';

/** Dem Browser zwischen schweren Schritten Zeit für Scrollen und Zeichnen geben. */
const breathe = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));

/** Läuft einem Ziel nach wie ein Mensch: fährt weich an, bremst weich ab, nie schneller als `max` je Sekunde. */
function follower(at: number) {
  let speed = 0;
  let pos = at;
  return {
    get at() { return pos; },
    jump(to: number) { pos = to; speed = 0; },
    step(goal: number, dt: number, max: number, time = 0.24) {
      const w = 2 / time;
      const x = w * dt;
      const fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const way = Math.min(max * time, Math.max(-max * time, pos - goal));
      const push = (speed + w * way) * dt;
      speed = (speed - w * push) * fade;
      pos = Math.min(1, Math.max(0, pos - way + (way + push) * fade));
      return pos;
    },
  };
}

/** So lange liegt das 3D-Plakat deckungsgleich auf dem flachen, bevor das Licht angeht, in Millisekunden. */
const HOLD = 420;
/** So lange dauert das Licht. Erst dann läuft die Kamera los. */
const DAWN = 520;

/**
 * Bühne für die 3D-Wand. Three.js lädt erst hier und nur im Browser, und zwar
 * gleich nach der Seite, damit alles steht, bevor jemand hinscrollt. Wer
 * schneller ist, liest flache Plakate. Steht 3D dann, geht genau an dem Plakat
 * das Licht an, das er gerade liest. Nie springt mitten im Scrollen das Bild um.
 * Alle Texte
 * stehen immer als HTML in der Seite, die 3D-Fassung ist für Screenreader
 * unsichtbar. Handy quer oder kein WebGL: normale Liste. Reduced Motion oder
 * Datensparen: Liste mit Knopf, wer die Bewegung will, schaltet sie selbst ein.
 */
export interface WallStageProps {
  /** Außerhalb der Komponente definieren, sonst baut jede Neuzeichnung die Bühne neu auf. */
  load: () => Promise<{ default: SceneFactory }>;
  length: 'paste' | 'walk';
  chapters: readonly PosterChapter[];
  /** Name des Abschnitts für Screenreader. */
  label: string;
}

export function WallStage({ load, length, chapters, label }: WallStageProps) {
  const track = useRef<HTMLElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const look = useRef<Look | null>(null);
  const [mode, setMode] = useState<Mode>('load');
  const [tilt, setTilt] = useState<Tilt>('none');
  const [offer, setOffer] = useState(false);
  const [wanted, setWanted] = useState(false);
  const free = length === 'walk';

  useEffect(() => {
    const el = track.current;
    const host = mount.current;
    const box = slot.current;
    if (!el || !host || !box) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Nur das quer gehaltene Handy. Hochkant bleiben auch kleinen Geräten mit Browserleisten über 500 px.
    const flatWindow = window.matchMedia('(max-height: 27rem)');
    let dead = false;
    let stop = () => {};
    let run = 0;
    let lite = false; // zweiter Anlauf mit einfacheren Einstellungen
    let paused = false;
    // Bis 3D steht, blättern die flachen Plakate beim Scrollen mit. Sonst zieht auf einem
    // langsamen Gerät die ganze Strecke am ersten Plakat vorbei.
    let leaf = 0;
    const leafThrough = () => {
      const b = el.getBoundingClientRect();
      const at = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight)));
      const now = free ? posterAt(at, chapters) : Math.round(at * (box.children.length - 1));
      [...box.children].forEach((c, i) => c.toggleAttribute('data-now', i === now));
      leaf = requestAnimationFrame(leafThrough);
    };
    const settle = (m: Mode) => {
      cancelAnimationFrame(leaf);
      if (m === 'load') leafThrough();
      setMode(m);
    };
    const back = () => {
      if (document.hidden || !paused) return;
      paused = false;
      void start();
    };
    document.addEventListener('visibilitychange', back);
    const giveUp = (why: string) => {
      el.dataset.why = why;
      // Im Hintergrund nimmt Android der Seite die Grafik weg. Kein Fehler: beim
      // Zurückkommen neu aufbauen.
      if (document.hidden) {
        settle('load');
        paused = true;
        return;
      }
      if (lite) {
        // Mitten in der Strecke ausgefallen: beim selben Kapitel weiterlesen.
        const b = el.getBoundingClientRect();
        const at = -b.top / Math.max(1, b.height - window.innerHeight);
        settle('list');
        if (at > 0 && at < 1) requestAnimationFrame(() => box.children[Math.round(at * (box.children.length - 1))]?.scrollIntoView({ block: 'start' }));
        return;
      }
      lite = true;
      void start();
    };

    const start = async () => {
      const id = ++run;
      stop();
      stop = () => {};
      const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      const spare = !wanted && (calm.matches || net?.saveData === true);
      setOffer(spare && !flatWindow.matches);
      if (spare || flatWindow.matches) {
        el.dataset.why = flatWindow.matches ? 'niedrig' : 'ruhig';
        return settle('list');
      }
      settle('load');
      try {
        const [{ createStage, vec2 }, scene, { createLook, canTilt, tiltPermission }] = await Promise.all([import('./stage'), load(), import('./look')]);
        if (dead || id !== run) return;
        const css = getComputedStyle(host);
        const r = box.getBoundingClientRect();
        const s = host.getBoundingClientRect();
        const layout = {
          vw: s.width,
          vh: s.height,
          w: r.width,
          h: r.height,
          shift: r.top - s.top + r.height / 2 - s.height / 2,
          phone: s.width < 760,
        };
        await breathe();
        // Die Bögen, wie sie im HTML stehen. Beim Abdruck darf keiner verschoben sein.
        const sheets = [...box.querySelectorAll<HTMLElement>('[data-poster]')];
        box.dataset.mass = '';
        const made = createStage(host, layout, sheets, css.getPropertyValue('--font-display') || 'sans-serif', lite);
        const { stage, dispose } = await made.finally(() => delete box.dataset.mass);
        if (dead || id !== run) return dispose();
        await breathe();
        if (dead || id !== run) return dispose();
        const api = scene.default(stage);
        if (process.env.NODE_ENV !== 'production') (window as unknown as { wand?: unknown }).wand = { ...stage, api };

        const target = () => {
          const b = el.getBoundingClientRect();
          return Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight)));
        };
        const body = follower(target());
        // Welches flache Plakat gerade hängt. Die Übergabe an 3D beginnt genau dort.
        let hold: number | undefined;
        let release = 0;
        let seen = true;
        let frame = 0;
        let last = performance.now();
        let slow = 0;
        const eyes = free ? createLook(el) : null;
        look.current = eyes;
        setTilt(free && canTilt() ? 'ask' : 'none');
        // Schon erlaubt: das Umsehen geht von selbst an, auch wenn die Erlaubnis
        // erst später in den Browser-Einstellungen kommt.
        let permission: PermissionStatus | null = null;
        const follow = () => {
          if (!eyes || look.current !== eyes || !permission) return;
          el.dataset.permission = permission.state;
          if (permission.state === 'denied') setTilt('blocked');
          else if (permission.state === 'prompt') setTilt('ask');
          else if (!calm.matches) void eyes.enableTilt().then((s) => look.current === eyes && setTilt(s));
        };
        if (eyes && canTilt())
          void tiltPermission().then((status) => {
            permission = status;
            follow();
            permission?.addEventListener('change', follow);
          });
        const still = { yaw: 0, pitch: 0 };
        const mouse = vec2();
        const eased = vec2();
        // Gezeichnet wird nur, wenn sich etwas ändert: das schont Akku und Grafikchip.
        const full = stage.renderer.getPixelRatio();
        let sharp = full; // Schärfe in Bewegung, im Stand immer voll
        let rest: 'frozen' | 'breeze' | 'busy' = 'busy';
        let wake = 0;
        let drawn = 0;
        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (!seen) return;
          if (hold !== undefined && now > release) hold = undefined;
          const was = body.at;
          const goal = target();
          // Wer die Strecke verlässt, zieht die Kamera schnell mit.
          const p = now > release + DAWN ? body.step(goal, dt, goal === 1 || goal === 0 ? 1.6 : 0.42) : was;
          const turned = eyes?.step(dt, Math.abs(p - was) / Math.max(dt, 0.001) / 10) ?? false;
          const lag = eased.distanceToSquared(mouse);
          eased.lerp(mouse, 1 - Math.exp(-dt * 4));
          stage.time.value += dt;
          const moving = Math.abs(p - was) > 1e-6 || turned || lag > 1e-6 || now < release + DAWN;
          if (moving) wake = now + 250;
          const idle = now > wake && rest !== 'busy';
          if (idle && (rest === 'frozen' || now - drawn < 30) && stage.renderer.getPixelRatio() === full) return;
          const step = now - drawn;
          drawn = now;
          const ratio = idle ? full : sharp;
          if (stage.renderer.getPixelRatio() !== ratio) stage.renderer.setPixelRatio(ratio);
          const state = api.update(p, stage.time.value, eased, eyes?.out ?? still, hold);
          rest = state.rest;
          const open = state.open;
          if (open !== (el.dataset.look === 'open')) el.dataset.look = open ? 'open' : '';
          stage.renderer.render(stage.scene, stage.camera);
          // Schwaches Gerät: in Bewegung lieber weniger Pixel als Ruckeln.
          if (idle || step > 200) return;
          slow = step > 21 ? slow + 1 : Math.max(0, slow - 0.5);
          if (slow > 12 && sharp > 1) {
            sharp = Math.max(1, sharp - 0.25);
            slow = 0;
          }
        };
        const io = new IntersectionObserver(([e]) => {
          seen = e?.isIntersecting ?? true;
        });
        io.observe(el);
        const move = (e: PointerEvent) => {
          if (e.pointerType === 'mouse') mouse.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
        };
        const lost = (e: Event) => {
          e.preventDefault();
          run++;
          stop();
          stop = () => {};
          giveUp('kontext verloren');
        };
        window.addEventListener('pointermove', move, { passive: true });
        stage.renderer.domElement.addEventListener('webglcontextlost', lost);
        stop = () => {
          cancelAnimationFrame(frame);
          io.disconnect();
          permission?.removeEventListener('change', follow);
          eyes?.dispose();
          look.current = null;
          window.removeEventListener('pointermove', move);
          stage.renderer.domElement.removeEventListener('webglcontextlost', lost);
          dispose();
        };
        // Shader aller Zustände im Hintergrund bauen, Texturen einzeln hochladen:
        // so bleibt das Scrollen beim Laden flüssig.
        for (const at of [0, 0.36, 1]) {
          await breathe();
          if (dead || id !== run) return;
          api.update(at, 0, eased, still);
          await stage.renderer.compileAsync(stage.scene, stage.camera);
        }
        for (const t of stage.textures()) {
          await breathe();
          if (dead || id !== run) return;
          stage.renderer.initTexture(t);
        }
        stage.renderer.setPixelRatio(0.25);
        // Einmal die ganze Strecke zeichnen, damit unterwegs nichts nachlädt.
        for (const at of [0, 0.2, 0.36, 0.52, 0.68, 0.84, 1]) {
          api.update(at, 0, eased, still);
          stage.renderer.render(stage.scene, stage.camera);
          await breathe();
          if (dead || id !== run) return;
        }
        stage.renderer.setPixelRatio(full);
        if (free) {
          const now = [...box.children].findIndex((c) => c.hasAttribute('data-now'));
          hold = Math.max(0, now);
          const b = el.getBoundingClientRect();
          const onStage = b.top < window.innerHeight && b.bottom > 0;
          // Mitte der Lesezeit. An den Enden genügt es, wenn man dort schon steht.
          const at = middle(hold);
          const to = target();
          body.jump(!onStage ? to : hold === 0 ? Math.min(at, to) : hold === chapters.length - 1 ? Math.max(at, to) : at);
          release = performance.now() + (onStage ? HOLD : 0);
          api.update(body.at, 0, eased, still, hold);
          stage.renderer.render(stage.scene, stage.camera);
        }
        frame = requestAnimationFrame(tick);
        settle('3d');
      } catch (err) {
        console.warn('3D-Wand nicht verfügbar.', err);
        if (!dead && id === run) giveUp(String(err));
      }
    };

    // Steht schon fest, dass es die Liste wird, sofort umbauen: Später würde die
    // Seite unter dem Leser zusammenrutschen.
    if (flatWindow.matches || calm.matches) void start();
    let near = false;
    const go = () => {
      if (near || dead) return;
      near = true;
      gate.disconnect();
      void start();
    };
    // Bei langsamem Netz oder Datensparen erst, wenn man der Bühne näher kommt.
    const gate = new IntersectionObserver(([e]) => e?.isIntersecting && go(), { rootMargin: '15% 0px' });
    gate.observe(el);
    // Sonst gleich nach der Seite selbst, damit 3D steht, bevor man unten ist.
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const thrifty = net?.saveData === true || /2g/.test(net?.effectiveType ?? '');
    const early = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 600 }) : setTimeout(go, 200));
    if (free && !thrifty) {
      if (document.readyState === 'complete') early();
      else window.addEventListener('load', early, { once: true });
    }
    // Nur echte Größenwechsel, nicht die ein- und ausfahrende Adressleiste.
    let w = window.innerWidth;
    let h = window.innerHeight;
    let timer = 0;
    const resize = () => {
      if (window.innerWidth === w && Math.abs(window.innerHeight - h) < 130) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        w = window.innerWidth;
        h = window.innerHeight;
        if (near) void start();
      }, 250);
    };
    const flip = () => near && void start();
    window.addEventListener('resize', resize);
    calm.addEventListener('change', flip);
    flatWindow.addEventListener('change', flip);
    return () => {
      dead = true;
      cancelAnimationFrame(leaf);
      gate.disconnect();
      window.removeEventListener('load', early);
      document.removeEventListener('visibilitychange', back);
      clearTimeout(timer);
      window.removeEventListener('resize', resize);
      calm.removeEventListener('change', flip);
      flatWindow.removeEventListener('change', flip);
      stop();
    };
  }, [load, free, wanted, chapters]);

  const toggleTilt = async () => {
    if (tilt === 'on') {
      look.current?.disableTilt();
      return setTilt('ask');
    }
    const eyes = look.current;
    const state = await eyes?.enableTilt();
    if (state && look.current === eyes) setTilt(state);
  };

  return (
    <section ref={track} className={`${styles.track} ${anton.variable}`} data-mode={mode} data-length={length} aria-label={label}>
      <div className={styles.stage}>
        {!free && (
          <div className={styles.back}>
            <Image src="/imagery/plakat/wall-dusk.webp" alt="" fill loading="eager" sizes="100vw" className={styles.wall} />
          </div>
        )}
        {free && mode === '3d' && <div className={`${styles.slot} ${styles.schatten}`} aria-hidden="true" />}
        {offer && mode === 'list' && (
          <div className={styles.offer}>
            <button type="button" onClick={() => setWanted(true)}>
              mit bewegung ansehen
            </button>
          </div>
        )}
        <div className={styles.slot} ref={slot}>
          {chapters.map((c, i) => (
            <div key={c.nr} className={styles.sheet} data-now={i === 0 ? '' : undefined}>
              <Sheet c={c} seed={131 + i} />
            </div>
          ))}
        </div>
        <div ref={mount} className={styles.mount} aria-hidden="true" />
        {free && mode === '3d' && (
          <div className={styles.look}>
            {tilt === 'ask' || tilt === 'on' ? (
              <button type="button" onClick={toggleTilt} aria-pressed={tilt === 'on'}>
                {tilt === 'on' ? 'dreh dich um. tippen für aus' : 'mit dem handy umschauen'}
              </button>
            ) : (
              <p aria-hidden="true">{tilt === 'blocked' ? 'zur seite wischen und umschauen' : 'ziehen und umschauen'}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

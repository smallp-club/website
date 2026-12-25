'use client';

import { useEffect, useRef, type RefObject } from 'react';
import type { Studio } from './studio';
import type { SheetSpec, View, ViewOptions } from './view';

type Griffe = typeof import('./griffe');

export interface PapierSetup {
  /** Welche Plakate im HTML gemeint sind. Leer heißt: hier gibt es gerade nichts. */
  sheets(root: HTMLElement): SheetSpec[];
  /** Läuft, sobald die Bühne steht und bevor sie sichtbar wird. `neu`: Noch hat sie niemand gesehen, nur dann bewegt sich etwas. */
  ready(v: View, griffe: Griffe, neu: boolean): void | (() => void);
  options?(root: HTMLElement): Partial<Pick<ViewOptions, 'brick' | 'tile' | 'shade' | 'light'>>;
  /** So lange nach dem ersten Erscheinen bleibt das HTML noch stehen, in Millisekunden. */
  wait?: number;
  /** Eigener Startschuss. Ohne ihn wartet das Papier, bis die ganze Seite geladen ist und der Browser Ruhe hat. */
  start?(): Promise<unknown>;
  /** Die Bühne steht, oder es ist klar, dass hier keine kommt. */
  fertig?(): void;
}

const idle = () =>
  new Promise<void>((r) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => r(), { timeout: 1200 })
      : setTimeout(r, 120),
  );

// Immer nur ein Plakat zur Zeit aufbauen, sonst stockt das Scrollen.
let line: Promise<void> = Promise.resolve();
const inLine = (job: () => Promise<void>) => (line = line.then(job, job));

/**
 * Macht aus HTML-Plakaten echtes Papier. Zuerst und ohne WebGL steht das HTML
 * da, mit allen Texten und Knöpfen. Kommt das Feld in die Nähe des Fensters,
 * legt sich die 3D-Fassung pixelgenau darüber. Ist es weit weg, wird sie wieder
 * abgebaut. Der Platzhalter ist `data-papier-buehne` im Element `root`.
 */
export function usePapier(root: RefObject<HTMLElement | null>, setup: PapierSetup) {
  const view = useRef<View | null>(null);
  const latest = useRef(setup);
  useEffect(() => {
    latest.current = setup;
  });

  useEffect(() => {
    const el = root.current;
    const host = el?.querySelector<HTMLElement>('[data-papier-buehne]');
    if (!el || !host) return;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (net?.saveData || window.matchMedia('(forced-colors: active)').matches) {
      latest.current.fertig?.();
      return;
    }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const born = performance.now();
    let dead = false;
    let near = false;
    /** Wer zurückscrollt, sieht dasselbe Plakat hängen und nicht noch einmal, wie es geklebt wird. */
    let seen = false;
    let run = 0;
    let undo: (() => void) | void;
    let leave: (() => void) | undefined;

    const stop = () => {
      run++;
      undo?.();
      undo = undefined;
      view.current?.dispose();
      view.current = null;
      delete el.dataset.papier;
      leave?.();
      leave = undefined;
    };

    const start = () => {
      stop();
      const id = run;
      const gone = () => dead || id !== run;
      void inLine(async () => {
        if (gone()) return;
        const eigen = latest.current.start?.();
        if (eigen) await eigen;
        else if (document.readyState !== 'complete')
          await new Promise((r) => window.addEventListener('load', r, { once: true }));
        const rest = (latest.current.wait ?? 0) - (performance.now() - born);
        if (rest > 0 && !calm.matches) await new Promise((r) => setTimeout(r, rest));
        await Promise.all([!eigen && idle(), document.fonts.ready]);
        if (gone()) return;
        let studio: Studio | undefined;
        try {
          const [{ enterStudio, leaveStudio }, { createView }, griffe] = await Promise.all([
            import('./studio'),
            import('./view'),
            import('./griffe'),
          ]);
          if (gone()) return;
          studio = await enterStudio();
          if (gone()) return leaveStudio();
          leave = leaveStudio;
          const sheets = latest.current.sheets(el);
          if (!sheets.length) return;
          const v = createView(studio, {
            host,
            scope: el,
            sheets,
            calm: calm.matches,
            ...latest.current.options?.(el),
          });
          view.current = v;
          v.canvas.addEventListener('contextlost', stop);
          const r = host.getBoundingClientRect();
          const offstage =
            r.top > window.innerHeight || r.bottom < 0 || r.left > window.innerWidth || r.right < 0;
          undo = latest.current.ready(v, griffe, offstage && !seen);
          await studio.renderer.compileAsync(v.scene, v.camera);
          if (gone()) return;
          if (studio.renderer.getContext().isContextLost()) throw new Error('Grafikzugang verloren');
          v.step(0);
          v.draw();
          host.appendChild(v.canvas);
          // Erst blendet die Leinwand ein, dann geht das HTML aus. So sieht man nie die Wand dazwischen.
          el.dataset.papier = offstage ? 'da' : 'kommt';
          if (!offstage)
            setTimeout(() => {
              if (!gone()) el.dataset.papier = 'da';
            }, 380);
          v.touch();
          latest.current.fertig?.();
        } catch (err) {
          latest.current.fertig?.();
          if (!gone()) stop();
          console.warn('3D-Papier nicht verfügbar, HTML bleibt.', err);
        }
      });
    };

    // An der Wand zum Vorbeigehen (`data-fenster`) wartet das meiste seitlich neben dem Bild. Dort
    // schneidet das Fenster alles ab, deshalb wird es selbst zum Maßstab für die Nähe.
    const fenster = el.closest<HTMLElement>('[data-fenster]');
    const steht = () => !!fenster && getComputedStyle(fenster).position === 'sticky';
    let gang = false;
    let wache: IntersectionObserver[] = [];
    const watch = () => {
      wache.forEach((o) => o.disconnect());
      gang = steht();
      const da = [false, !gang];
      const auf = (i: number, ziel: Element, init: IntersectionObserverInit) => {
        const o = new IntersectionObserver(([e]) => {
          da[i] = !!e?.isIntersecting;
          const now = da.every(Boolean);
          if (now === near) return;
          near = now;
          if (near) start();
          else stop();
        }, init);
        o.observe(ziel);
        return o;
      };
      wache = [auf(0, gang ? fenster! : host, { rootMargin: '70% 0px' })];
      if (gang) wache.push(auf(1, host, { root: fenster, rootMargin: '0px 50%' }));
    };
    watch();
    const eye = new IntersectionObserver(([e]) => {
      const v = view.current;
      if (e?.isIntersecting) seen = true;
      if (!v || !e) return;
      v.seen = e.isIntersecting;
      if (v.seen) v.touch();
    });
    eye.observe(host);

    let w = host.clientWidth;
    let h = host.clientHeight;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      if (steht() !== gang) watch();
      // Die Adressleiste am Handy ändert nur die Höhe ein wenig. Das zählt nicht.
      if (host.clientWidth === w && Math.abs(host.clientHeight - h) < 90) return;
      w = host.clientWidth;
      h = host.clientHeight;
      if (!near) return;
      clearTimeout(timer);
      stop();
      timer = window.setTimeout(start, 250);
    });
    ro.observe(host);
    const flip = () => {
      if (steht() !== gang) watch();
      if (near) start();
    };
    calm.addEventListener('change', flip);
    return () => {
      dead = true;
      clearTimeout(timer);
      wache.forEach((o) => o.disconnect());
      eye.disconnect();
      ro.disconnect();
      calm.removeEventListener('change', flip);
      stop();
    };
  }, [root]);

  return view;
}

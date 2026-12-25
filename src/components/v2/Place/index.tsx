'use client';

import { useEffect, useRef } from 'react';
import { BUILD, PLACES, type PlaceName } from './places';
import styles from './Place.module.css';

const idle = () =>
  new Promise<void>((r) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => r(), { timeout: 1500 })
      : setTimeout(r, 200),
  );

/**
 * Der Ort hinter einem Titelplakat. Zuerst steht ein Standbild da, das Plakat
 * ist normales HTML. Ist die Seite geladen und der Browser hat Luft, kommt die
 * 3D-Fassung pixelgenau darunter und übernimmt. Wer Daten
 * sparen eingestellt hat oder kein WebGL hat, behält das Standbild. Bei weniger
 * Bewegung zeichnet die 3D-Fassung genau ein Bild: alles hängt schon, nichts rührt sich.
 */
export function Place({ name }: { name: PlaceName }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = root.current;
    const head = host?.closest('header');
    const poster = head?.querySelector<HTMLElement>('[data-poster]');
    const tilt = poster?.parentElement;
    if (!host || !head || !poster || !tilt) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dead = false;
    let run = 0;
    let stop = () => {};

    const start = async () => {
      const id = ++run;
      stop();
      stop = () => {};
      delete head.dataset.live;
      const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (net?.saveData) return;
      if (document.readyState !== 'complete')
        await new Promise((r) => window.addEventListener('load', r, { once: true }));
      await idle();
      const gone = () => dead || id !== run;
      if (gone()) return;
      try {
        const [{ createPlace }, { build }] = await Promise.all([import('./scene'), BUILD[name]()]);
        if (gone()) return;
        const phone = window.innerWidth < 760;
        const place = await createPlace({
          build,
          host,
          head,
          poster,
          tilt,
          phone,
          calm: calm.matches,
        });
        if (gone()) return place.dispose();
        place.update(0, 0, 0, 0);
        await place.compile();
        for (const t of place.textures) {
          await idle();
          if (gone()) return place.dispose();
          if (t.image) place.renderer.initTexture(t);
        }
        if (calm.matches) {
          // Einmal durchspulen, damit jedes Teil an seinem Platz ankommt.
          for (let at = 0; at < place.inviteAt; at += 0.05) place.update(at, 0.05, 0, 0);
          place.update(place.inviteAt + 8, 8, 0, 0);
          place.draw();
          stop = place.dispose;
          head.dataset.live = '';
          return;
        }
        // Alles, was später auftaucht, einmal klein mitzeichnen, damit später nichts nachlädt.
        const full = place.renderer.getPixelRatio();
        place.renderer.setPixelRatio(0.2);
        for (const at of [0.7, 1.1, place.inviteAt - 0.5]) {
          place.update(at, 0, 0, 0);
          await place.compile();
          place.draw();
          await idle();
          if (gone()) return place.dispose();
        }
        place.renderer.setPixelRatio(full);
        place.update(0, 0, 0, 0);
        place.draw();
        if (process.env.NODE_ENV !== 'production')
          (window as unknown as { ort?: unknown }).ort = place;

        // Erst wenn das HTML-Plakat ausgeblendet ist, rührt sich etwas. Sonst sähe man es doppelt.
        let t = -0.85;
        let last = performance.now();
        let drawn = 0;
        let frame = 0;
        let seen = true;
        let wake = last + 9000;
        let invited = false;
        let slow = 0;
        let ratio = full;
        const mouse = { x: 0, y: 0, ex: 0, ey: 0 };
        let scroll = window.scrollY;

        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (
            !seen ||
            document.hidden ||
            (process.env.NODE_ENV !== 'production' && 'ortHalt' in window)
          )
            return;
          if (window.scrollY !== scroll) {
            scroll = window.scrollY;
            wake = now + 600;
          }
          const ty = mouse.y - (scroll / Math.max(1, head.clientHeight)) * 3;
          const k = 1 - Math.exp(-dt * 5);
          mouse.ex += (mouse.x - mouse.ex) * k;
          mouse.ey += (ty - mouse.ey) * k;
          // Passiert nichts mehr, ruht der Grafikchip ganz. Das Licht steht dann einfach still.
          if (now > wake) return;
          // Nur noch wanderndes Licht: halbe Bildrate reicht.
          if (
            !busy &&
            now - drawn < 30 &&
            Math.abs(mouse.x - mouse.ex) + Math.abs(ty - mouse.ey) < 0.01
          ) {
            t += dt;
            return;
          }
          t += dt;
          if (!invited && t > place.inviteAt) {
            const { spot } = place;
            // Erst vormachen, wenn die Stelle zu sehen ist. Am Handy verdeckt unten das Menü.
            const y = spot.y + head.getBoundingClientRect().top;
            if (y > 0 && y < window.innerHeight - (window.innerWidth < 1024 ? 110 : 40)) {
              invited = true;
              place.invite(spot.x, spot.y, t, belegt);
            }
          }
          const step = now - drawn;
          drawn = now;
          busy = place.update(t, dt, mouse.ex, mouse.ey);
          place.draw();
          if (busy) wake = Math.max(wake, now + 1500);
          // Schwaches Gerät: lieber weniger Pixel als Ruckeln.
          if (step > 200 || !busy) return;
          slow = step > 22 ? slow + 1 : Math.max(0, slow - 0.5);
          if (slow > 10 && ratio > 1) {
            ratio = Math.max(1, ratio - 0.25);
            place.renderer.setPixelRatio(ratio);
            slow = 0;
          }
        };
        let busy = true;

        const at = (e: PointerEvent) => {
          const b = head.getBoundingClientRect();
          return { x: e.clientX - b.left, y: e.clientY - b.top };
        };
        const room = place.avoid ?? 0;
        /** Verdeckt etwas dieser Größe hier Text oder Plakat, oder steckt es hinter einem Foto? */
        const belegt = (x: number, y: number, hw: number, hh: number) => {
          const b = head.getBoundingClientRect();
          return [
            poster,
            ...head.querySelectorAll(
              '[data-inner] p, [data-inner] img, [data-inner] form, [data-hint]',
            ),
          ].some((el) => {
            const q = el.getBoundingClientRect();
            return (
              x + hw >= q.left - b.left &&
              x - hw <= q.right - b.left &&
              y + hh >= q.top - b.top &&
              y - hh <= q.bottom - b.top
            );
          });
        };
        /** Nächste freie Höhe. */
        const clear = (x: number, y: number) => {
          const free = (at: number) => !belegt(x, at, room, room);
          for (let d = 0; d < head.clientHeight; d += 8) {
            if (y + d < head.clientHeight - room && free(y + d)) return y + d;
            if (y - d > room && free(y - d)) return y - d;
          }
          return y;
        };
        const blocked = (e: Event) =>
          (e.target as Element).closest('a,button,input,label,textarea,form') !== null;
        let from: { x: number; y: number } | null = null;
        const move = (e: PointerEvent) => {
          const p = at(e);
          if (e.pointerType === 'mouse') {
            mouse.x = (p.x / head.clientWidth) * 2 - 1;
            mouse.y = 1 - (p.y / head.clientHeight) * 2;
            place.point(p.x, p.y);
          }
          wake = performance.now() + 4000;
          if (place.wipe && from && !blocked(e)) place.wipe(from.x, from.y, p.x, p.y, t);
          from = p;
        };
        const leave = () => {
          from = null;
        };
        const down = (e: PointerEvent) => {
          if (!blocked(e)) from = at(e);
        };
        const click = (e: MouseEvent) => {
          if (blocked(e) || window.getSelection()?.toString()) return;
          const p = at(e as PointerEvent);
          wake = performance.now() + 4000;
          busy = true;
          place.touch(p.x, room && !place.sucht ? clear(p.x, p.y) : p.y, t, belegt);
          place.wipe?.(p.x, p.y, p.x, p.y, t);
        };
        const io = new IntersectionObserver(([e]) => {
          seen = e?.isIntersecting ?? true;
          if (seen) wake = Math.max(wake, performance.now() + 4000);
        });
        io.observe(head);
        const lost = (e: Event) => {
          e.preventDefault();
          run++;
          stop();
          stop = () => {};
          delete head.dataset.live;
        };
        head.addEventListener('pointermove', move, { passive: true });
        head.addEventListener('pointerdown', down, { passive: true });
        head.addEventListener('pointerleave', leave);
        head.addEventListener('pointercancel', leave);
        head.addEventListener('click', click);
        place.canvas.addEventListener('webglcontextlost', lost);
        stop = () => {
          cancelAnimationFrame(frame);
          io.disconnect();
          head.removeEventListener('pointermove', move);
          head.removeEventListener('pointerdown', down);
          head.removeEventListener('pointerleave', leave);
          head.removeEventListener('pointercancel', leave);
          head.removeEventListener('click', click);
          place.canvas.removeEventListener('webglcontextlost', lost);
          place.dispose();
        };
        head.dataset.live = '';
        frame = requestAnimationFrame(tick);
      } catch (err) {
        console.warn('3D-Ort nicht verfügbar, Standbild bleibt.', err);
      }
    };

    void start();
    // Andere Breite oder umbrochener Kopf: neu aufbauen. Die Adressleiste am Handy zählt nicht.
    let w = head.clientWidth;
    let h = head.clientHeight;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      if (head.clientWidth === w && Math.abs(head.clientHeight - h) < 4) return;
      w = head.clientWidth;
      h = head.clientHeight;
      clearTimeout(timer);
      timer = window.setTimeout(() => void start(), 250);
    });
    ro.observe(head);
    const flip = () => void start();
    calm.addEventListener('change', flip);
    return () => {
      dead = true;
      clearTimeout(timer);
      ro.disconnect();
      calm.removeEventListener('change', flip);
      stop();
      delete head.dataset.live;
    };
  }, [name]);

  return (
    <div
      className={styles.place}
      data-place={name}
      data-ding={'ding' in PLACES[name] || undefined}
      aria-hidden="true"
    >
      <div ref={root} className={styles.mount} />
      <span className={styles.spot} data-spot="" />
      <p className={styles.hint} data-hint="">
        {PLACES[name].hint}
      </p>
    </div>
  );
}

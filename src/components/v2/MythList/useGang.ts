import { useCallback, useEffect, type RefObject } from 'react';
import { animate } from 'framer-motion';

/** So viel Wand bleibt neben einem Plakat frei, das ins Bild geholt wird. */
const LUFT = 24;

/**
 * Bedienung für den Gang an der Wand. Das Vorbeiziehen selbst ist CSS, hier kommt
 * dazu, was man dabei erwartet: seitlich wischen und seitlich scrollen bewegt die
 * Wand auch, und was per Tastatur den Fokus bekommt, kommt ins Bild.
 *
 * Hängen die Plakate untereinander, tut der Hook nichts.
 */
export function useGang(wall: RefObject<HTMLElement | null>) {
  const show = useCallback(
    (poster: HTMLElement, behavior: ScrollBehavior = 'smooth') => {
      const weg = wall.current?.querySelector<HTMLElement>('[data-weg]');
      if (!weg?.offsetHeight) return;
      const start = weg.getBoundingClientRect().top + window.scrollY;
      const r = poster.getBoundingClientRect();
      const drin = r.left >= LUFT && r.right <= window.innerWidth - LUFT;
      const da = window.scrollY >= start && window.scrollY <= start + weg.offsetHeight;
      if (drin && da) return;
      // Wie weit die Wand schon gezogen ist, plus der Weg bis zur Mitte.
      const jetzt = Math.min(weg.offsetHeight, Math.max(0, window.scrollY - start));
      const ziel = jetzt + r.left + r.width / 2 - window.innerWidth / 2;
      window.scrollTo({
        top: start + Math.min(weg.offsetHeight, Math.max(0, ziel)),
        behavior,
      });
    },
    [wall],
  );

  useEffect(() => {
    const el = wall.current;
    const weg = el?.querySelector<HTMLElement>('[data-weg]');
    const fenster = el?.querySelector<HTMLElement>('[data-fenster]');
    if (!el || !weg || !fenster) return;
    const off = new AbortController();
    const { signal } = off;
    const geht = () => weg.offsetHeight > 0;

    el.addEventListener(
      'focusin',
      (e) => {
        const ziel = e.target as HTMLElement;
        const poster = ziel.closest('li');
        if (geht() && poster && ziel.matches(':focus-visible')) show(poster, 'instant');
      },
      { signal },
    );

    // Trackpad quer. Ohne preventDefault blättert der Browser stattdessen eine Seite zurück.
    fenster.addEventListener(
      'wheel',
      (e) => {
        if (!geht() || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        window.scrollBy({ top: e.deltaX, behavior: 'instant' });
      },
      { passive: false, signal },
    );

    // Finger quer. Senkrecht bleibt beim Browser (`touch-action: pan-y`).
    let finger: { id: number; x: number; t: number; v: number } | null = null;
    let lauf: ReturnType<typeof animate> | undefined;
    fenster.addEventListener(
      'pointerdown',
      (e) => {
        lauf?.stop();
        if (geht() && e.pointerType === 'touch' && e.isPrimary)
          finger = { id: e.pointerId, x: e.clientX, t: e.timeStamp, v: 0 };
      },
      { signal },
    );
    fenster.addEventListener(
      'pointermove',
      (e) => {
        if (finger?.id !== e.pointerId) return;
        const dx = finger.x - e.clientX;
        const dt = Math.max(1, e.timeStamp - finger.t);
        finger = { ...finger, x: e.clientX, t: e.timeStamp, v: finger.v * 0.4 + (dx / dt) * 600 };
        window.scrollBy({ top: dx, behavior: 'instant' });
      },
      { signal },
    );
    const los = (e: PointerEvent) => {
      if (finger?.id !== e.pointerId) return;
      const { v, t } = finger;
      finger = null;
      if (e.type === 'pointercancel' || e.timeStamp - t > 80 || Math.abs(v) < 60) return;
      lauf = animate(window.scrollY, 0, {
        type: 'inertia',
        velocity: v,
        power: 0.4,
        timeConstant: 325,
        onUpdate: (top) => window.scrollTo({ top, behavior: 'instant' }),
      });
    };
    fenster.addEventListener('pointerup', los, { signal });
    fenster.addEventListener('pointercancel', los, { signal });

    return () => {
      lauf?.stop();
      off.abort();
    };
  }, [wall, show]);

  return show;
}

'use client';

import { useRef, type ReactNode } from 'react';
import { Buehne } from './Buehne';
import { usePapier } from './usePapier';

export interface AushangProps {
  children: ReactNode;
  className?: string;
  /** `anlegen`: Papier kommt mit Abstand und legt sich an. `abrollen`: wird von oben abgerollt. */
  art?: 'anlegen' | 'abrollen';
  /** Mit Tapezierbürste. Nur für Plakate, um die es gerade geht. */
  buerste?: boolean;
  /** Das Papier klebt auf der Ziegelwand (`<Wand />` im selben Abschnitt). */
  ziegel?: boolean;
  /** Bahnen eines großen Plakats: liegen flach übereinander, nicht mit Abstand. */
  dicht?: boolean;
  shade?: number;
  /** Helligkeit, 1 ist normal. Für dunkles Papier auf dunklem Grund etwas mehr. */
  light?: number;
}

/**
 * Hängt die Plakate darin als echtes Papier auf. Jedes Plakat trägt
 * `data-papier-ersatz`. Was `data-spaet` trägt, wird erst nach den anderen
 * darübergeklebt. Der Inhalt darf vom Server kommen.
 */
export function Aushang({
  children,
  className,
  art = 'anlegen',
  buerste,
  ziegel,
  dicht,
  shade,
  light,
}: AushangProps) {
  const root = useRef<HTMLDivElement>(null);
  // Ob das Plakat schon zu sehen war, als die Bühne kam.
  const plan = useRef<{ late: boolean; hidden: boolean }[]>([]);
  usePapier(root, {
    sheets(el) {
      plan.current = [];
      return [...el.querySelectorAll<HTMLElement>('[data-papier-ersatz]')]
        .filter((p) => p.offsetParent !== null)
        .map((p, i) => {
          const late = p.dataset.spaet !== undefined;
          plan.current.push({
            late,
            hidden: late && getComputedStyle(p).clipPath.includes('100%'),
          });
          return {
            el: p,
            seed: Number(p.dataset.saat ?? i * 7 + 3),
            z: i * (dicht ? 0.0008 : 0.006),
            edge: dicht ? 0.45 : undefined,
          };
        });
    },
    options: (el) => ({
      brick: ziegel
        ? el.closest('section, header')?.querySelector<HTMLElement>('[data-wand]')
        : null,
      shade,
      light,
    }),
    ready(v, { flat, settle, unroll }, offstage) {
      v.blaetter.forEach(flat);
      if (v.calm) return;
      const brush = buerste ? v.studio.brush() : undefined;
      if (brush) v.scene.add(brush.group);
      const show = v.blaetter.map((b, i) => {
        const { late, hidden } = plan.current[i]!;
        if (!offstage && !hidden) return null;
        const roll = late || art === 'abrollen';
        const run = (p: number) =>
          roll ? unroll(v, b, p, late ? brush : undefined) : settle(b, p);
        run(0);
        return () =>
          v.play(roll ? 1.35 : 0.85, run, () => flat(b), late ? 0.45 : i * (roll ? 0.2 : 0.14));
      });
      if (!offstage) {
        show.forEach((s) => s?.());
        return;
      }
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e?.isIntersecting) return;
          io.disconnect();
          show.forEach((s) => s?.());
        },
        { threshold: 0.3 },
      );
      io.observe(root.current!);
      return () => io.disconnect();
    },
  });
  return (
    <div ref={root} className={className}>
      {children}
      <Buehne />
    </div>
  );
}

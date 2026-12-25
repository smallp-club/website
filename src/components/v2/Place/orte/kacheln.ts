import * as THREE from 'three';
import { PX, smooth, span } from '../../Wall3d/stage';
import { ecke, SITZT } from '../halt/punkte';
import { makeGround } from '../ground';
import { makeSteam } from '../steam';
import type { Build, Halt, Poster } from '../types';

/** Nasses Papier hält auf Kacheln von allein: Die letzte Ecke zieht sich selbst an die Wand. */
function haltWasser(p: Poster): Halt {
  const TROCKEN = 4;
  return {
    done: SITZT + 0.5,
    update(t) {
      p.u.uFront.value = p.h + 0.4;
      ecke(p, t);
      p.u.uFresh.value = 0.05;
      p.u.uWet.value.set(p.h + 0.4, 0, 0.45 * (1 - smooth(span(t, 0, TROCKEN))));
    },
  };
}

/** Glasierte, beschlagene Kacheln. Man wischt hinein, danach beschlagen sie wieder. */
export const build: Build = async (c) => {
  const steam = makeSteam(c.vw, c.vh);
  c.keep(steam.map);
  const ground = await makeGround(c, 'kacheln', {
    tint: 0xd3efe4,
    tile: new THREE.Vector2(1.5, 1.5),
    bump: 0.9,
    fog: { map: steam.map, size: new THREE.Vector2(c.W, c.H) },
  });
  const p = c.hang({ ...ground, press: 0.5 });
  return {
    halt: haltWasser(p),
    light: { env: 0.62, sun: 2.9, gobo: 'fenster' },
    wipe: steam.wipe,
    invite(mx, my, now) {
      const x = (mx + c.W / 2) * PX;
      const y = -my * PX;
      // Ein Augenzwinkern: Punkt, Strich, Lächeln.
      const s = c.phone ? 0.75 : 1;
      const seg = (pts: [number, number][], start: number) => {
        for (let i = 1; i < pts.length; i++)
          steam.wipe(
            x + pts[i - 1]![0] * s,
            y + pts[i - 1]![1] * s,
            x + pts[i]![0] * s,
            y + pts[i]![1] * s,
            now + start + i * 0.03,
            9,
          );
      };
      seg(
        [
          [-30, -24],
          [-30, -14],
        ],
        0,
      );
      seg(
        [
          [16, -18],
          [26, -20],
          [38, -17],
        ],
        0.3,
      );
      seg(
        Array.from({ length: 15 }, (_, i): [number, number] => {
          const a = 0.35 + (i / 14) * 2.45;
          return [Math.cos(a) * 48, Math.sin(a) * 40];
        }),
        0.55,
      );
    },
    update: (t) => steam.update(t),
  };
};

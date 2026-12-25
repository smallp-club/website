import * as THREE from 'three';
import { PX, lerp, smooth, span } from '../../Wall3d/stage';
import { box, lack, metall, zittern } from '../bau';
import { addWall, groundMaterial } from '../ground';
import { hangFree } from '../halt/pendel';
import { makeSteam } from '../steam';
import type { Build } from '../types';

/** Schultafel, frisch gewischt. Man malt mit Kreide, nach einer Weile wischt sie sich selbst. */
export const build: Build = async (c) => {
  const kreide = makeSteam(c.vw, c.vh, { hold: 14, fade: 3, width: 1100 });
  c.keep(kreide.map);
  const size = new THREE.Vector2(c.W, c.H);
  addWall(
    c,
    groundMaterial({
      key: 'tafel',
      tint: 0x1f4a42,
      roughness: 0.78,
      chalk: { map: kreide.map, size },
    }),
  );
  const none = c.keep(new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1));
  none.needsUpdate = true;
  const p = c.hang({
    relief: none,
    tile: new THREE.Vector2(1, 1),
    press: 0,
    contact: 0.8,
    pins: 5,
  });

  // Klemmleiste, wie für Landkarten: oben offen, dann schnappt sie zu.
  const leiste = new THREE.Group();
  const B = p.w + 0.09;
  const T = c.phone ? 0.036 : 0.05;
  const ruecken = box(B, 0.018, 0.022, 0.005, metall(0xdadede, 0.34));
  ruecken.position.set(0, T * 0.62, 0.012);
  const klappe = new THREE.Group();
  const blech = box(B, T, 0.008, 0.0035, metall(0xe6eaea, 0.3));
  blech.position.set(0, -T / 2, 0.004);
  klappe.add(blech);
  klappe.position.set(0, T * 0.62, 0.02);
  leiste.add(ruecken, klappe);
  for (const s of [-1, 1]) {
    const cap = box(0.016, T * 1.5, 0.034, 0.006, lack(0x23282a, 0.5));
    cap.position.set((s * B) / 2, 0.004, 0.016);
    leiste.add(cap);
  }
  p.g.parent!.add(leiste);
  leiste.position.copy(p.g.localToWorld(new THREE.Vector3(0, p.h / 2 - T * 0.12, 0)));
  leiste.rotation.z = p.g.rotation.z;

  const SHUT = 1.15;
  const strich = (pts: [number, number][], start: number, step: number) => {
    for (let i = 1; i < pts.length; i++)
      kreide.wipe(...pts[i - 1]!, ...pts[i]!, start + i * step, 2.6);
  };
  return {
    halt: {
      done: SHUT + 0.4,
      update(t) {
        // Der Bogen hängt schon, nur die Klemme schnappt noch einmal nach.
        const open = smooth(span(t, 0.1, 0.45)) * (1 - smooth(span(t, SHUT - 0.1, SHUT)));
        klappe.rotation.x = -open * 1.15 - Math.abs(zittern(t - SHUT, 0.16, 50, 12));
        p.pose(0, 0, p.h / 2, 0, 0.004);
        hangFree(p, 0.95, 0.18);
      },
    },
    light: { env: 0.5, sun: 3.4, gobo: 'fenster' },
    wipe: (x0, y0, x1, y1, now) => kreide.wipe(x0, y0, x1, y1, now, 2.8),
    invite(mx, my, now) {
      // Malt ein § und unterstreicht es.
      const x = (mx + c.W / 2) * PX;
      const y = -my * PX;
      const s = c.phone ? 0.8 : 1.15;
      const bogen = (cy: number, a: number, b: number, r = 15): [number, number][] =>
        Array.from({ length: 13 }, (_, i) => {
          const w = a + ((b - a) * i) / 12;
          return [x + Math.cos(w) * r * s, y + (cy + Math.sin(w) * r) * s];
        });
      strich([...bogen(-32, -0.5, -4), ...bogen(-3, -1.1, 1.4)], now, 0.022);
      strich([...bogen(3, 2.05, 4.55), ...bogen(32, -0.85, 2.65)], now + 0.62, 0.022);
      strich(
        Array.from({ length: 9 }, (_, i): [number, number] => [
          x + (-40 + i * 10) * s,
          y + (62 + Math.sin(i * 1.4) * 2) * s,
        ]),
        now + 1.05,
        0.02,
      );
    },
    update: (t) => kreide.update(t),
  };
};

import * as THREE from 'three';
import { anflug, druck, FARBE, mesh, satz, zittern } from '../bau';
import { makeDrops } from '../drops';
import { corners, haltPunkte } from '../halt/punkte';
import { makeGround } from '../ground';
import { nadel } from '../nadel';
import type { Build } from '../types';

const ZETTEL = [
  { bg: '#fdfcf8', text: ['gelesen.'], pin: FARBE.koralle },
  { bg: '#7bdcb5', text: ['stimmt', 'alles.'], pin: FARBE.weiss },
  { bg: '#f7dc7c', text: ['§ 5', 'schön.'], pin: FARBE.petrol },
  { bg: '#fdfcf8', text: ['ordnung', 'muss sein.'], pin: FARBE.mint },
  { bg: '#f7b39d', text: ['amtlich', 'nett hier.'], pin: FARBE.petrol },
];

/** Pinnwand im Hausflur. Jeder Tipp heftet einen Zettel an. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'kork', {
    tint: 0xfff6dc,
    tile: new THREE.Vector2(0.85, 0.85),
    bump: 0.8,
  });
  const p = c.hang({ ...ground, press: 0.05, contact: 0.6, pins: 4 });
  const halt = haltPunkte(
    p,
    corners(p, c.phone ? 0.027 : 0.042).map((k, i) => {
      const o = nadel([FARBE.koralle, FARBE.petrol, FARBE.gelb, FARBE.mint][i]!);
      return {
        ...k,
        object: o,
        move(dt) {
          const e = anflug(dt, 0.32);
          o.visible = dt > -0.32;
          o.position.set(k.x + (1 - e) * 0.1, k.y + (1 - e) * 0.12, 0.002 + (1 - e) * 0.7);
          // Keiner steckt gerade.
          o.rotation.set(
            [0.32, 0.2, 0.36, 0.26][i]! + zittern(dt, 0.14),
            [0.2, -0.26, 0.14, -0.2][i]!,
            0,
          );
        },
      };
    }),
  );
  const S = c.phone ? 0.18 : 0.25;
  const geo = new THREE.PlaneGeometry(S, S, 10, 10);
  const pos = geo.getAttribute('position');
  // Unten hebt sich der Zettel, weil nur oben eine Nadel steckt.
  for (let i = 0; i < pos.count; i++) {
    const d = Math.max(0, 0.5 - pos.getY(i) / S);
    pos.setZ(i, 0.003 + d * d * 0.03);
  }
  geo.computeVertexNormals();
  const drops = makeDrops(
    ZETTEL.map((z) => {
      const o = new THREE.Group();
      const blatt = mesh(
        geo,
        new THREE.MeshStandardMaterial({
          roughness: 0.85,
          side: THREE.DoubleSide,
          map: c.keep(
            druck(256, 256, (g) => {
              g.fillStyle = z.bg;
              g.fillRect(0, 0, 256, 256);
              g.fillStyle = '#161616';
              z.text.forEach((l, i) =>
                satz(g, c.font, l, 24, 138 + (i - (z.text.length - 1) / 2) * 50, 208, 46),
              );
            }),
          ),
        }),
      );
      const pin = nadel(z.pin);
      pin.name = 'nadel';
      pin.position.set(0, S * 0.36, 0.003);
      o.add(blatt, pin);
      return o;
    }),
    { max: 16, time: 0.6 },
    (o, t, n) => {
      const turn = Math.sin(n * 2.4) * 0.16;
      const fall = Math.min(1, t / 0.5);
      const e = 1 - Math.pow(1 - fall, 3);
      o.position.z = (n % 40) * 0.0006 + (1 - e) * 0.35;
      // Sitzt die Nadel, pendelt der Zettel einmal nach.
      const swing =
        t > 0.5 ? Math.sin((t - 0.5) * 22) * Math.exp(-(t - 0.5) * 7) * 0.14 * (1 - t) * 2 : 0;
      o.rotation.z = turn + (1 - e) * 0.5 + swing;
      const pin = o.getObjectByName('nadel');
      if (pin) {
        const s = anflug(t - 0.55, 0.4);
        pin.position.z = 0.003 + (1 - s) * 0.55;
        pin.rotation.set(0.3, Math.sin(n * 1.7) * 0.3, 0);
      }
    },
  );
  c.scene.add(drops.group);
  return {
    halt,
    light: { env: 0.55, sun: 3.1, gobo: 'fenster' },
    avoid: (S / 2) * 380 + 8,
    touch: (x, y, now) => drops.add(x, y, now),
    invite: (x, y, now) => drops.add(x, y, now),
    update: (t) => drops.update(t),
  };
};

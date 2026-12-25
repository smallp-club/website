import * as THREE from 'three';
import { caveat } from '../../Plakat/fonts';
import { anflug, FARBE, zittern } from '../bau';
import { makeDrops } from '../drops';
import { corners, haltPunkte } from '../halt/punkte';
import { makeGround } from '../ground';
import { nadel } from '../nadel';
import type { Belegt, Build } from '../types';
import { macheZettel, type Fertig } from './zettel';

interface Haengt {
  o: THREE.Object3D;
  s: Fertig;
  x: number;
  y: number;
  /** Abstand zur Wand, wenn er auf einem anderen liegt. */
  lage: number;
}

/** Wie breit und hoch sich zwei Zettel überlappen. */
const ueber = (d: Haengt, x: number, y: number, s: Fertig) => [
  Math.min(d.x + d.s.hw, x + s.hw) - Math.max(d.x - d.s.hw, x - s.hw),
  Math.min(d.y + d.s.hh, y + s.hh) - Math.max(d.y - d.s.hh, y - s.hh),
];
/** Darf `s` dort hängen, ohne eine Nadel von `d` zu verdecken oder seinen Text zu verstecken? */
const frei = (d: Haengt, x: number, y: number, s: Fertig) => {
  const [b, h] = ueber(d, x, y, s) as [number, number];
  if (b <= 0 || h <= 0) return true;
  // Ein schmaler Streifen am Rand ist frei von Schrift.
  if (b > d.s.hw * 0.1 && h > d.s.hh * 0.08) return false;
  return d.s.halt.every(
    ([nx, ny]) => Math.abs(d.x + nx - x) > s.hw + 0.03 || Math.abs(d.y + ny - y) > s.hh + 0.03,
  );
};
const schief = (n: number) => Math.sin(n * 2.4 - 0.4) * 0.11;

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
  const hand = caveat.style.fontFamily;
  await document.fonts.load(`600 40px ${hand}`).catch(() => {});
  const sorten = macheZettel(c.font, hand, c.phone ? 0.8 : 1, c.keep);
  // Zuerst kommt der Aufkleber, und nur einmal, denn er bleibt kleben. Danach fängt jeder Besuch
  // woanders an. Es geht reihum, so kommt kein Zettel wieder, solange er noch hängt.
  const reihe = sorten
    .map((_, i) => i)
    .slice(1)
    .sort(() => Math.random() - 0.5);
  const sorte = (n: number) => (n ? reihe[(n - 1) % reihe.length]! : 0);
  const platz = Math.round((c.W * c.H) / 0.16);
  const drops = makeDrops(
    sorten.map((s) => s.o),
    { max: Math.min(sorten.length - 2, Math.max(8, platz)), time: 0.62, faellt: true },
    (o, t, n) => {
      const fall = Math.min(1, t / 0.5);
      const e = 1 - Math.pow(1 - fall, 3);
      o.position.z = ((o.userData.lage as number | undefined) ?? 0) + (1 - e) * 0.35;
      // Sitzt der erste Halt, pendelt der Zettel einmal nach.
      const swing =
        t > 0.5 ? Math.sin((t - 0.5) * 22) * Math.exp(-(t - 0.5) * 7) * 0.12 * (1 - t) * 2 : 0;
      o.rotation.z = schief(n) + (1 - e) * 0.5 + swing;
      let i = 0;
      for (const k of o.children) {
        if (k.name !== 'halt') continue;
        const s = anflug(t - 0.55 - i * 0.18, 0.4);
        k.position.z = (k.userData.fuss as number) + (1 - s) * 0.55;
        if (k.userData.kippt) k.rotation.set(0.3 - i * 0.12, Math.sin(n * 1.7 + i * 2) * 0.3, 0);
        else k.rotation.z = (k.userData.dreh as number) + (1 - s) * 0.4;
        i++;
      }
    },
  );
  const haengt: Haengt[] = [];
  let gezaehlt = 0;
  /** Am Rechner liegt oben die Leiste der Navigation über der Wand. */
  const kopf = c.phone ? 0.02 : 0.2;
  /**
   * Sucht rund um den Finger die nächste Stelle, an der kein Papier über einer Nadel liegt und
   * jeder Zettel lesbar bleibt. Gibt es keine, fallen die ab, die im Weg sind.
   */
  const pinne = (x: number, y: number, now: number, belegt?: Belegt) => {
    const s = sorten[sorte(gezaehlt)]!;
    const aufDerWand = (px: number, py: number) =>
      Math.abs(px) < c.W / 2 - s.hw - 0.02 &&
      py < -s.hh - kopf &&
      py > -c.H + s.hh + 0.03 &&
      !belegt?.(px, py, s.hw + 0.02, s.hh + 0.02);
    const suche = (gut: (px: number, py: number) => boolean, weit: number) => {
      if (gut(x, y)) return [x, y] as const;
      for (let r = 0.03; r < weit; r += 0.03)
        for (let i = 0; i < 18; i++) {
          const w = i * 2.4 + r * 9;
          const q = [x + Math.cos(w) * r, y + Math.sin(w) * r] as const;
          if (gut(...q)) return q;
        }
      return undefined;
    };
    const ort =
      suche((px, py) => aufDerWand(px, py) && haengt.every((d) => frei(d, px, py, s)), 0.5) ??
      suche(
        (px, py) => aufDerWand(px, py) && haengt.every((d) => !d.s.fest || frei(d, px, py, s)),
        2,
      );
    // Text und Plakat bleiben immer frei, notfalls kommt nichts dazu.
    if (!ort) return;
    const [px, py] = ort;
    for (let i = haengt.length - 1; i >= 0; i--)
      if (!frei(haengt[i]!, px, py, s)) drops.weg(haengt.splice(i, 1)[0]!.o, now);
    // Liegt er auf einem anderen, dann auch wirklich obenauf.
    const lage = haengt.reduce(
      (z, d) =>
        ueber(d, px, py, s).every((v) => v > -0.03) ? Math.max(z, d.lage + d.s.hub + 0.004) : z,
      0,
    );
    const o = drops.add(px, py, now, sorte(gezaehlt++));
    o.userData.lage = lage;
    o.userData.fest = s.fest;
    haengt.push({ o, s, x: px, y: py, lage });
    for (let i = haengt.length - 1; i >= 0; i--) if (!drops.hat(haengt[i]!.o)) haengt.splice(i, 1);
  };
  c.scene.add(drops.group);
  return {
    halt,
    light: { env: 0.55, sun: 3.1, gobo: 'fenster' },
    avoid: 60,
    sucht: true,
    touch: pinne,
    invite: pinne,
    update: (t) => drops.update(t),
  };
};

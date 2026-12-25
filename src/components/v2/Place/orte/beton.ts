import * as THREE from 'three';
import { lerp, smooth, span } from '../../Wall3d/stage';
import { drehen, FARBE, lack, mesh, metall, schnur, zittern } from '../bau';
import { makeDrops } from '../drops';
import { makeGround } from '../ground';
import type { Build } from '../types';

/** Blume aus einem Riss: Stiel, zwei Blätter, Blüte. Wächst entlang ihres Stiels. */
function blume(farbe: number, mitte: number, blattzahl: number, hoch: number) {
  const o = new THREE.Group();
  const gruen = lack(0x4c9a6d, 0.6);
  const bogen = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.012, hoch * 0.5, 0.05),
    new THREE.Vector3(-0.008, hoch, 0.075),
  );
  const stiel = mesh(new THREE.TubeGeometry(bogen, 16, 0.0038, 6), gruen);
  stiel.name = 'stiel';
  o.add(stiel);
  const form = new THREE.SphereGeometry(1, 12, 8);
  for (const s of [-1, 1]) {
    const b = mesh(form, gruen);
    const halter = new THREE.Group();
    b.scale.set(0.036, 0.013, 0.003);
    b.position.x = s * 0.034;
    halter.add(b);
    halter.name = 'blatt';
    halter.position.copy(bogen.getPoint(s < 0 ? 0.3 : 0.45));
    halter.rotation.z = s * 0.55;
    o.add(halter);
  }
  const kopf = new THREE.Group();
  kopf.name = 'kopf';
  kopf.position.copy(bogen.getPoint(1));
  kopf.rotation.set(-0.12, 0.1, 0);
  const mat = lack(farbe, 0.62);
  for (let i = 0; i < blattzahl; i++) {
    const w = (i / blattzahl) * Math.PI * 2;
    const b = mesh(form, mat);
    b.scale.set(0.034, (0.034 * 3.1) / blattzahl + 0.004, 0.0045);
    b.position.set(Math.cos(w) * 0.036, Math.sin(w) * 0.036, 0.002 + (i % 2) * 0.002);
    b.rotation.set(0, 0, w);
    kopf.add(b);
  }
  const auge = mesh(form, lack(mitte, 0.75));
  auge.scale.set(0.017, 0.017, 0.01);
  auge.position.z = 0.006;
  kopf.add(auge);
  o.add(kopf);
  return o;
}

/** Heller Sichtbeton. Tippt man drauf, wächst etwas. */
export const build: Build = async (c) => {
  const spalte = c.column;
  // Ankerlöcher wie im echten Betonbau, nur dort, wo kein Text steht.
  const holes: THREE.Vector2[] = [];
  if (spalte)
    for (const y of [-0.42, -1.5])
      for (const x of [spalte - 0.16, spalte * 0.42]) holes.push(new THREE.Vector2(x, y));
  const ground = await makeGround(c, 'beton', {
    tint: 0xfffaf3,
    tile: new THREE.Vector2(2, 2),
    bump: 0.55,
    panel: spalte,
    holes,
  });
  const p = c.hang({ ...ground, press: 0, contact: 0.9, pins: 4 });

  // Vier Ösen, vier Seile, eins nach dem anderen wird straff gezogen. Der Bogen selbst hängt schon.
  const stahl = metall(0xd5d9da, 0.26);
  const seilMat = lack(FARBE.koralle, 0.75);
  const rand = c.phone ? 0.022 : 0.028;
  const weg = c.phone ? 0.036 : 0.085;
  const zieht = [0.7, 0.95, 1.2, 1.45];
  const pins = p.u.uPins.value;
  const ecken = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ].map(([sx, sy], i) => {
    const x = sx! * (p.w / 2 - rand);
    const y = sy! * (p.h / 2 - rand);
    const oese = mesh(new THREE.TorusGeometry(c.phone ? 0.0095 : 0.012, 0.0036, 10, 24), stahl);
    const haken = drehen(
      [
        [0.0001, 0.034],
        [0.009, 0.033],
        [0.011, 0.028],
        [0.0055, 0.022],
        [0.0055, 0.008],
        [0.013, 0.004],
        [0.013, 0],
      ],
      stahl,
      20,
    );
    const hx = sx! * (p.w / 2 + weg * 0.8);
    const hy = sy! * (p.h / 2 + weg * 0.55);
    haken.position.set(hx, hy, 0);
    const hin = schnur(c.phone ? 0.0032 : 0.004, seilMat, 16);
    const her = schnur(c.phone ? 0.0032 : 0.004, seilMat, 16);
    p.g.add(oese, haken, hin.mesh, her.mesh);
    return { x, y, hx, hy, oese, hin, her, at: zieht[i]! };
  });
  p.u.uFront.value = p.h + 0.4;
  p.u.uBelly.value = 0.18;
  ecken.forEach((k, i) => pins[i]!.set(k.x, k.y, 1, Math.min(p.w, p.h) * 0.42));
  const von = new THREE.Vector3();
  const nach = new THREE.Vector3();

  const KINDS = [
    blume(FARBE.koralle, FARBE.gelb, 8, 0.17),
    blume(FARBE.weiss, FARBE.gelb, 11, 0.21),
    blume(FARBE.gelb, 0x7a4a26, 9, 0.15),
    blume(0x3fae8a, FARBE.weiss, 6, 0.19),
  ];
  const G = c.phone ? 1.05 : 1.5;
  const drops = makeDrops(KINDS, { max: 26, time: 1.25 }, (o, t, n) => {
    const e = 1 - Math.pow(1 - Math.min(1, t / 0.72), 3);
    const auf = span(t, 0.38, 1);
    const feder = auf <= 0 ? 0 : 1 - Math.exp(-auf * 6) * Math.cos(auf * 9);
    const groesse = G * (0.82 + ((n * 7) % 5) * 0.09);
    o.scale.setScalar(groesse);
    o.rotation.z = Math.sin(n * 2.1) * 0.24 + Math.sin(t * 9) * 0.05 * (1 - t);
    for (const k of o.children) {
      if (k.name === 'stiel') k.scale.set(1, Math.max(0.001, e), Math.max(0.001, e));
      if (k.name === 'blatt') k.scale.setScalar(Math.max(0.001, smooth(span(t, 0.25, 0.7))));
      if (k.name === 'kopf') {
        k.scale.setScalar(Math.max(0.001, feder));
        const h = (k.userData.h ??= k.position.y) as number;
        k.position.y = h * e;
      }
    }
  });
  c.scene.add(drops.group);
  return {
    halt: {
      done: 1.9,
      update(t) {
        const los = smooth(span(t, 0, 0.5));
        const zuege = ecken.map((k) => smooth(span(t, k.at - 0.25, k.at)));
        ecken.forEach((k, i) => {
          const zug = zuege[i]!;
          const z = 0.006;
          k.oese.position.set(k.x, k.y, z);
          von.set(k.x, k.y, z + 0.002);
          nach.set(k.hx, k.hy, 0.016);
          const schlaff = los * (1 - zug);
          const summt = zittern(t - k.at, 0.006, 70, 9);
          k.hin.set(von, nach, schlaff * 0.05 + summt, schlaff * 0.03);
          nach.z = 0.024;
          k.her.set(von, nach, schlaff * 0.075 - summt, schlaff * 0.045);
        });
      },
    },
    light: { env: 0.6, sun: 3.2, gobo: 'laub' },
    avoid: 0.13 * 380,
    // Der Finger zeigt auf die Blüte, der Stiel fängt darunter an.
    touch: (x, y, now) => drops.add(x, y - 0.12 * G, now),
    invite(x, y, now) {
      drops.add(x, y - 0.12, now);
      drops.add(x + 0.17, y - 0.17, now + 0.35);
    },
    update: (t) => drops.update(t),
  };
};

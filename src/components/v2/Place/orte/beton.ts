import * as THREE from 'three';
import { smooth, span } from '../../Wall3d/stage';
import { drehen, FARBE, lack, mesh, metall, schnur, zittern } from '../bau';
import { makeDrops } from '../drops';
import { makeGround } from '../ground';
import type { Belegt, Build } from '../types';
import { macheMoos } from './moos';

/** Heller Sichtbeton. Jeder Tipp pflanzt ein Moosbüschel, aus vielen wird eine Mooswand. */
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

  const sorten = macheMoos(c.phone);
  const platz = Math.round((c.W * c.H) / 0.05);
  const drops = makeDrops(
    sorten.map((s) => s.o),
    { max: Math.min(c.phone ? 24 : 44, Math.max(10, platz)), time: 1.5, faellt: true },
    (o, t, n) => {
      o.rotation.z = Math.sin(n * 2.1) * 0.7;
      let i = 0;
      for (const k of o.children) {
        // Ein Kissen nach dem anderen quillt aus der Wand, zuletzt strecken sich die Kapseln.
        const an = k.name === 'kissen' ? i++ * 0.13 : 0.5;
        const e = 1 - Math.pow(1 - span(t, an, an + 0.48), 3);
        const s = Math.max(0.001, e) * ((k.userData.s as number | undefined) ?? 1);
        k.scale.set(s, s, s * (0.35 + 0.65 * smooth(span(t, an + 0.1, an + 0.5))));
      }
    },
  );
  const steht: { o: THREE.Object3D; x: number; y: number }[] = [];
  /** Am Rechner liegt oben die Leiste der Navigation über der Wand. */
  const kopf = c.phone ? 0.02 : 0.2;
  /**
   * Wächst dort, wo der Finger hinzeigt. Steht da schon Moos, wächst es am Rand weiter,
   * nie über Text oder Plakat.
   */
  const pflanze = (x: number, y: number, now: number, belegt?: Belegt) => {
    const { r } = sorten[drops.count % sorten.length]!;
    const frei = (px: number, py: number, eng: number) =>
      Math.abs(px) < c.W / 2 - r * 0.4 &&
      py < -r - kopf &&
      py > -c.H + r * 0.5 &&
      !belegt?.(px, py, r + 0.02, r + 0.02) &&
      steht.every((d) => Math.hypot(d.x - px, d.y - py) > r * eng);
    const suche = (eng: number) => {
      for (let q = 0; q < 2; q += 0.025)
        for (let i = 0; i < (q ? 16 : 1); i++) {
          const w = i * 2.4 + q * 11;
          const [px, py] = [x + Math.cos(w) * q, y + Math.sin(w) * q];
          if (frei(px, py, eng)) return [px, py] as const;
        }
      return undefined;
    };
    const ort = suche(1.15) ?? suche(0);
    if (!ort) return;
    steht.push({ o: drops.add(...ort, now), x: ort[0], y: ort[1] });
    for (let i = steht.length - 1; i >= 0; i--) if (!drops.hat(steht[i]!.o)) steht.splice(i, 1);
  };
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
    avoid: 50,
    sucht: true,
    touch: pflanze,
    invite(x, y, now, belegt) {
      for (let i = 0; i < 4; i++) pflanze(x, y, now + i * 0.3, belegt);
    },
    update: (t) => drops.update(t),
  };
};

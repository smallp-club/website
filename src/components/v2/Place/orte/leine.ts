import * as THREE from 'three';
import { smooth, span } from '../../Wall3d/stage';
import { box, druck, FARBE, lack, mesh, metall, satz, schnur, zittern } from '../bau';
import { hangFree, lift, pendel } from '../halt/pendel';
import { makeGround } from '../ground';
import type { Build } from '../types';

/** Wäscheklammer aus Holz. Nullpunkt ist die Stelle, an der sie greift. */
function klammer(mat: THREE.Material, feder: THREE.Material) {
  const o = new THREE.Group();
  for (const s of [-1, 1]) {
    const arm = box(0.0105, 0.1, 0.012, 0.0035, mat);
    arm.position.set(s * 0.0065, 0.014, 0.012);
    arm.rotation.z = s * -0.045;
    o.add(arm);
  }
  const wire = box(0.03, 0.007, 0.016, 0.003, feder);
  wire.position.set(0, 0.012, 0.012);
  o.add(wire);
  return o;
}

const SPUREN = [
  ['kultur', '#7bdcb5'],
  ['psychologie', '#fdfcf8'],
  ['persönliches', '#f7dc7c'],
] as const;

/** Leine vor heller Wand. Ein Tipp ist ein Windstoß, der über die Leine läuft. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'putz', {
    tint: 0xe3efe9,
    tile: new THREE.Vector2(1.7, 1.7),
    bump: 1,
  });
  const p = c.hang({ ...ground, press: 0, contact: 1, pins: 3 });
  const holz = lack(0xd9b27c, 0.6);
  const stahl = metall(0xc4c9ca, 0.3);
  const RAUS = 0.075;

  const kx = p.w / 2 - Math.min(0.14, p.w * 0.16);
  const links = klammer(holz, stahl);
  const rechts = klammer(holz, stahl);
  links.position.set(-kx, p.h / 2, 0);
  p.g.add(links, rechts);
  rechts.position.set(kx, p.h / 2, 0);
  const oben = p.g.localToWorld(new THREE.Vector3(0, p.h / 2, 0)).y + 0.006;

  const seil = schnur(0.004, lack(FARBE.weiss, 0.7), 60);
  c.scene.add(seil.mesh);
  const a = new THREE.Vector3(-c.W / 2 - 0.2, oben + 0.035, RAUS);
  const b = new THREE.Vector3(c.W / 2 + 0.2, oben + 0.035, RAUS);

  // Die drei angekündigten Texte: rechts daneben, so viele, wie Platz haben.
  // Steht der Platz unter dem Text, bekommen sie dort eine eigene Leine.
  const { spot } = c;
  const unten = spot.y + spot.h / 2 < p.g.position.y - p.h / 2;
  const rechtsAb = unten ? spot.x - spot.w / 2 : p.g.position.x + p.w / 2 + 0.16;
  const frei = unten ? spot.w : c.W / 2 - 0.12 - rechtsAb;
  const bw = unten ? Math.min(0.3, (spot.w - 0.2) / 3) : 0.3;
  const zahl = unten ? 3 : Math.max(0, Math.min(3, Math.floor((frei + 0.08) / (bw + 0.08))));
  const hoch = unten ? spot.y + spot.h / 2 - 0.1 : oben;
  const leine2 = unten ? schnur(0.004, lack(FARBE.weiss, 0.7), 60) : undefined;
  if (leine2) c.scene.add(leine2.mesh);
  const a2 = a.clone().setY(hoch + 0.03);
  const b2 = b.clone().setY(hoch + 0.03);
  const blaetter = Array.from({ length: zahl }, (_, i) => {
    const [name, farbe] = SPUREN[i]!;
    const o = new THREE.Group();
    const geo = new THREE.PlaneGeometry(bw, bw * 1.38, 8, 12);
    geo.translate(0, -bw * 0.69, 0);
    const flat = Float32Array.from(geo.getAttribute('position').array);
    const m = mesh(
      geo,
      new THREE.MeshStandardMaterial({
        roughness: 0.85,
        side: THREE.DoubleSide,
        map: c.keep(
          druck(320, 442, (g) => {
            g.fillStyle = farbe;
            g.fillRect(0, 0, 320, 442);
            g.fillStyle = '#161616';
            satz(g, c.font, name, 30, 98, 260, 50);
            g.fillStyle = 'rgba(22,22,22,.55)';
            satz(g, c.font, 'nur eine idee', 30, 142, 200, 24);
            g.fillStyle = 'rgba(22,22,22,.2)';
            for (let z = 0; z < 8; z++)
              g.fillRect(30, 196 + z * 26, z === 7 ? 130 : 260 - ((z * 37) % 30), 7);
          }),
        ),
      }),
    );
    const k = klammer(holz, stahl);
    o.add(m, k);
    const gap = (frei - zahl * bw) / Math.max(1, zahl);
    o.position.set(rechtsAb + bw / 2 + i * (bw + gap) + gap * (unten ? 0.5 : 0.3), hoch, RAUS);
    c.scene.add(o);
    return { o, geo, flat, x: o.position.x, ph: i * 1.9 };
  });

  /** Windstöße: Ort und Zeit. */
  let gust = { x: 0, at: -9, k: 0 };
  const wehen = (x: number, now: number, k: number) => {
    gust = { x, at: now, k };
  };
  const wind = (x: number, t: number, ph = 0) => {
    const e = t - gust.at - Math.abs(x - gust.x) * 0.22;
    return gust.at < 0 || e < 0
      ? 0
      : // Der erste Schwung geht nach vorn, dort ist Platz.
        -gust.k * Math.exp(-e * 1.15) * Math.sin(e * 5.2 + ph * 0.15) * Math.min(1, e * 5);
  };
  return {
    halt: {
      done: 0.4,
      update(t) {
        // Der Bogen hängt fest an seinen Klammern, nur der Wind geht durch.
        const w = wind(p.g.position.x, t);
        p.pose(0, -kx, p.h / 2, 0, RAUS - 0.004, w * 0.05);
        hangFree(p, 0.96, 0.18 + Math.abs(w) * 0.5);
        seil.set(a, b, 0.03 + Math.abs(w) * 0.012, w * 0.02);
        leine2?.set(a2, b2, 0.03 + Math.abs(w) * 0.012, w * 0.02);
        for (const s of blaetter) {
          const v = wind(s.x, t, s.ph);
          const ruhe = Math.sin(t * 1.3 + s.ph) * 0.05;
          // Zur Wand hin ist wenig Platz, nach vorn viel.
          s.o.rotation.set(
            v * (v > 0 ? 0.12 : 0.85) + ruhe * 0.4,
            ruhe * 0.6 + v * 0.22,
            Math.sin(s.ph * 3) * 0.02 + v * 0.03,
          );
          const pos = s.geo.getAttribute('position');
          for (let i = 0; i < pos.count; i++) {
            const down = -s.flat[i * 3 + 1]! / (bw * 1.38);
            const across = s.flat[i * 3]! / bw;
            pos.setZ(
              i,
              0.003 +
                down *
                  down *
                  (0.02 + Math.abs(v) * 0.07) *
                  (0.6 + 0.4 * Math.cos(across * 2.2 + s.ph + t * 1.6)) +
                Math.sin(down * 5 - t * 3 + s.ph) * down * (0.004 + Math.abs(v) * 0.02),
            );
          }
          pos.needsUpdate = true;
          s.geo.computeVertexNormals();
        }
      },
    },
    light: { env: 0.6, sun: 3.1, gobo: 'laub' },
    touch: (x, _y, now) => wehen(x, now, 1),
    invite: (_x, _y, now) => wehen(c.W / 2, now, 0.8),
    update: (t) => gust.at >= 0 && t - gust.at < 3.6,
  };
};

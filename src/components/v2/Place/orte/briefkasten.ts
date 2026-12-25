import * as THREE from 'three';
import { lerp, smooth, span } from '../../Wall3d/stage';
import { anflug, box, drehen, druck, FARBE, lack, mesh, metall, satz, zittern } from '../bau';
import { corners, haltPunkte } from '../halt/punkte';
import { makeGround } from '../ground';
import type { Build } from '../types';

const MOTIVE = [
  { bg: '#1d5556', ink: '#fdfcf8', top: '0', foot: 'cent' },
  { bg: '#f08a6c', ink: '#161616', top: 'p', foot: 'small p club' },
  { bg: '#7bdcb5', ink: '#0f2b26', top: '∞', foot: 'kostenlos' },
  { bg: '#f2c14e', ink: '#161616', top: '+1', foot: 'mit-glied' },
];

/** Briefmarke mit gezähntem Rand. */
const marke = (k: (typeof MOTIVE)[number], font: string) =>
  druck(208, 256, (g) => {
    g.fillStyle = '#fdfcf8';
    g.fillRect(0, 0, 208, 256);
    g.globalCompositeOperation = 'destination-out';
    for (let x = 8; x < 208; x += 16)
      for (const y of [0, 256]) {
        g.beginPath();
        g.arc(x, y, 5.6, 0, 7);
        g.fill();
      }
    for (let y = 8; y < 256; y += 16)
      for (const x of [0, 208]) {
        g.beginPath();
        g.arc(x, y, 5.6, 0, 7);
        g.fill();
      }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = k.bg;
    g.fillRect(20, 20, 168, 216);
    g.fillStyle = k.ink;
    g.textAlign = 'center';
    satz(g, font, k.top, 104, k.top === 'p' ? 96 : 110, 150, 150);
    satz(g, font, k.foot, 104, 210, 140, 24);
  });

const brief = (font: string) =>
  druck(320, 208, (g) => {
    g.fillStyle = '#fdfcf8';
    g.fillRect(0, 0, 320, 208);
    g.strokeStyle = 'rgba(40,40,30,.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(160, 112);
    g.lineTo(320, 0);
    g.stroke();
    g.fillStyle = '#7bdcb5';
    g.beginPath();
    g.arc(160, 108, 24, 0, 7);
    g.fill();
    g.fillStyle = '#0f2b26';
    g.textAlign = 'center';
    satz(g, font, 'p', 160, 102, 40, 34);
  });

/** Holzstempel mit dickem Knauf, wie auf dem Postamt. */
function stempel() {
  const o = new THREE.Group();
  const holz = lack(0xb98552, 0.45);
  o.add(
    drehen(
      [
        [0.0001, 0],
        [0.07, 0],
        [0.07, 0.022],
      ],
      lack(0x2b2f30, 0.7),
    ),
    drehen(
      [
        [0.07, 0.022],
        [0.074, 0.03],
        [0.066, 0.05],
        [0.024, 0.075],
        [0.02, 0.12],
        [0.036, 0.16],
        [0.042, 0.19],
        [0.034, 0.218],
        [0.0001, 0.228],
      ],
      holz,
    ),
  );
  return o;
}

const abdruck = (font: string) =>
  druck(420, 240, (g) => {
    g.strokeStyle = g.fillStyle = 'rgba(22,30,34,.86)';
    g.lineWidth = 7;
    for (const r of [104, 72]) {
      g.beginPath();
      g.arc(120, 120, r, 0, 7);
      g.stroke();
    }
    g.textAlign = 'center';
    satz(g, font, 'post', 120, 96, 90, 34);
    satz(g, font, 'ist da', 120, 136, 104, 34);
    g.lineWidth = 6;
    for (let y = 60; y <= 180; y += 30) {
      g.beginPath();
      for (let x = 236; x <= 412; x += 4) g.lineTo(x, y + Math.sin((x - 236) / 14) * 6);
      g.stroke();
    }
    // Stempelfarbe deckt nie ganz.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(0,0,0,${0.2 + ((i * 37) % 50) / 80})`;
      g.fillRect((i * 71) % 420, (i * 113) % 240, 2 + (i % 4), 2 + (i % 3));
    }
  });

/** Ein Briefkasten an heller Hauswand. Jeder Tipp wirft einen Brief ein. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'putz', {
    tint: 0xf3ebdd,
    tile: new THREE.Vector2(1.7, 1.7),
    bump: 1.1,
  });
  const p = c.hang({ ...ground, press: 0.06, pins: 4 });

  const marken = MOTIVE.map(
    (k) =>
      new THREE.MeshStandardMaterial({
        map: c.keep(marke(k, c.font)),
        alphaTest: 0.5,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }),
  );
  const S = c.phone ? 0.86 : 1;
  const halt = haltPunkte(
    p,
    corners(p, 0).map((k, i) => {
      const o = mesh(new THREE.PlaneGeometry(0.104 * S, 0.128 * S), marken[i]!);
      const turn = [-0.1, 0.09, -0.07, 0.12][i]!;
      return {
        ...k,
        object: o,
        move(dt) {
          const e = anflug(dt, 0.4);
          o.visible = dt > -0.4;
          // Klebt halb auf der Wand, sonst läge sie auf der Schrift.
          o.position.set(k.x + k.sx * 0.02, k.y + k.sy * 0.026, 0.0065 + (1 - e) * 0.5);
          o.rotation.set((1 - e) * 0.7, (1 - e) * -0.5, turn + (1 - e) * 0.5);
        },
      };
    }),
  );
  // Zum Schluss wird abgestempelt.
  const HIT = 2;
  const tool = stempel();
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28 * S, 0.16 * S),
    new THREE.MeshStandardMaterial({
      map: c.keep(abdruck(c.font)),
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    }),
  );
  const mx = p.w / 2;
  const my = p.h / 2 + 0.03;
  mark.position.set(mx + 0.03 * S, my, 0.0085);
  mark.rotation.z = 0.14;
  mark.receiveShadow = true;
  p.g.add(mark, tool);

  // Der Kasten
  const { spot } = c;
  const w = Math.min(0.5, spot.w * 0.86, spot.h * 0.74);
  const k = w / 0.5;
  const kasten = new THREE.Group();
  kasten.position.set(spot.x, spot.y, 0);
  kasten.scale.setScalar(k);
  const gelb = lack(FARBE.gelb, 0.34);
  const body = box(0.5, 0.6, 0.2, 0.03, gelb);
  body.position.z = 0.1;
  const slot = box(0.36, 0.05, 0.01, 0.004, lack(0x14181a, 0.9));
  slot.position.set(0, 0.17, 0.198);
  const flap = new THREE.Group();
  const lid = box(0.4, 0.085, 0.012, 0.005, gelb);
  lid.position.set(0, -0.0425, 0.008);
  const lip = box(0.4, 0.012, 0.022, 0.005, gelb);
  lip.position.set(0, -0.08, 0.016);
  flap.add(lid, lip);
  flap.position.set(0, 0.215, 0.2);
  const schild = mesh(
    new THREE.PlaneGeometry(0.24, 0.06),
    new THREE.MeshStandardMaterial({
      roughness: 0.6,
      map: c.keep(
        druck(480, 120, (g) => {
          g.fillStyle = '#fdfcf8';
          g.fillRect(0, 0, 480, 120);
          g.fillStyle = '#161616';
          g.textAlign = 'center';
          satz(g, c.font, 'small p club', 240, 58, 400, 62);
        }),
      ),
    }),
  );
  schild.position.set(0, -0.02, 0.2015);
  const halter = box(0.262, 0.08, 0.004, 0.002, metall(0xe3e6e6, 0.3));
  halter.position.set(0, -0.02, 0.199);
  const schloss = drehen(
    [
      [0.0001, 0.006],
      [0.014, 0.006],
      [0.018, 0.003],
      [0.018, 0],
    ],
    metall(0xe3e6e6, 0.25),
  );
  schloss.position.set(0, -0.2, 0.2);
  const key = box(0.003, 0.012, 0.002, 0.0009, lack(0x202425));
  key.position.set(0, -0.2, 0.2065);
  kasten.add(body, slot, flap, halter, schild, schloss, key);
  c.scene.add(kasten);

  // Briefe: fliegen vom Finger in den Schlitz.
  const post = new THREE.MeshStandardMaterial({
    map: c.keep(brief(c.font)),
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const env = new THREE.PlaneGeometry(0.3, 0.195);
  const briefe = Array.from({ length: 5 }, () => {
    const m = mesh(env, post);
    m.position.z = -0.6;
    c.scene.add(m);
    return { m, from: new THREE.Vector2(), at: -9 };
  });
  let next = 0;
  let clack = -9;
  const FLY = 0.75;
  const werfen = (x: number, y: number, now: number) => {
    const b = briefe[next++ % briefe.length]!;
    b.from.set(x, y);
    b.at = now;
  };
  return {
    halt: {
      done: HIT + 0.8,
      update(t) {
        halt.update(t);
        const down = smooth(span(t, HIT - 0.55, HIT));
        const up = smooth(span(t, HIT + 0.12, HIT + 0.65));
        const away = 1 - down + up;
        tool.visible = away < 1;
        tool.scale.setScalar(S);
        tool.position.set(mx + away * 0.55 - 0.02, my + away * 0.5, 0.01 + away * 0.55);
        tool.rotation.set(-away * 0.7, away * 0.6, 0.1);
        mark.visible = t >= HIT;
      },
    },
    light: { env: 0.6, sun: 3, gobo: 'laub' },
    touch: werfen,
    invite: (_x, _y, now) => werfen(spot.x - 0.5, spot.y + 0.5, now),
    update(t) {
      let busy = false;
      let open = 0;
      for (const b of briefe) {
        const e = (t - b.at) / FLY;
        b.m.visible = e < 1.35 || b.at < 0;
        if (b.at < 0 || e >= 1.35) {
          b.m.position.z = -0.6;
          continue;
        }
        busy = true;
        const fly = smooth(Math.min(1, e));
        const into = smooth(span(e, 1, 1.35));
        open = Math.max(open, smooth(span(e, 0.62, 0.9)) * (1 - span(e, 1.25, 1.35)));
        if (e > 1.3 && clack < b.at) clack = t;
        const sx = spot.x;
        const sy = spot.y + 0.17 * k;
        b.m.scale.setScalar(k * lerp(0.7, 1, Math.min(1, e * 4)));
        // Zum Schluss liegt er waagerecht vor dem Schlitz und rutscht hinein.
        const flach = smooth(span(e, 0.55, 1));
        b.m.position.set(
          lerp(b.from.x, sx, fly),
          lerp(b.from.y, sy, fly) + Math.sin(Math.min(1, e) * Math.PI) * 0.16,
          0.04 + Math.sin(Math.min(1, e) * Math.PI) * 0.4 + flach * (0.3 * k) - into * 0.26 * k,
        );
        b.m.rotation.set(-flach * 1.5, 0, Math.sin(b.from.x * 9) * 0.5 * (1 - fly));
      }
      const since = t - clack;
      flap.rotation.x = -open * 1.25 + (since < 0.6 ? -Math.abs(zittern(since, 0.35, 34, 9)) : 0);
      kasten.rotation.z = since < 0.8 ? zittern(since, 0.02, 40, 8) : 0;
      return busy || since < 0.8;
    },
  };
};

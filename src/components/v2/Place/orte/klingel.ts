import * as THREE from 'three';
import { smooth, span } from '../../Wall3d/stage';
import { box, drehen, druck, FARBE, lack, mesh, metall, satz, schnur, zittern } from '../bau';
import { hangFree, lift, pendel } from '../halt/pendel';
import { makeGround } from '../ground';
import type { Build } from '../types';

/** Wer hier wohnt und was zurückkommt. */
const PARTEIEN = [
  ['small p', 'moin.'],
  ['mit-glied', 'komm rein.'],
  ['ohne-glied', 'du auch.'],
  ['jemand', 'bin da.'],
  ['niemand', 'keiner da.'],
] as const;

/** Klingelbrett neben der Haustür. Wer klingelt, bekommt eine Antwort. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'putz', {
    tint: 0xbfe0d6,
    tile: new THREE.Vector2(1.7, 1.7),
    bump: 1.3,
  });
  const p = c.hang({ ...ground, press: 0, contact: 0.8, pins: 3 });

  // Bild am Nagel: zwei Löcher, eine Schnur.
  const up = 0.115;
  const nagel = new THREE.Group();
  const kopf = drehen(
    [
      [0.0001, 0.034],
      [0.009, 0.033],
      [0.0125, 0.029],
      [0.012, 0.026],
      [0.004, 0.025],
      [0.004, 0],
    ],
    metall(0xc8a24c, 0.3),
    20,
  );
  nagel.add(kopf);
  const hx = Math.min(0.24, p.w * 0.24);
  const garn = lack(FARBE.koralle, 0.8);
  const links = schnur(0.0035, garn, 14);
  const rechts = schnur(0.0035, garn, 14);
  const oese = metall(0xd9c07a, 0.3);
  for (const s of [-1, 1]) {
    const o = mesh(new THREE.TorusGeometry(0.008, 0.0028, 8, 20), oese);
    o.position.set(s * hx, p.h / 2 - 0.022, 0.0065);
    p.g.add(o);
  }
  c.scene.add(nagel, links.mesh, rechts.mesh);
  const at = new THREE.Vector3();
  const loch = new THREE.Vector3();
  p.g.updateMatrixWorld();
  nagel.position.copy(p.g.localToWorld(at.set(0, p.h / 2 + up, 0))).setZ(0);
  const haken = new THREE.Vector3(nagel.position.x, nagel.position.y + 0.004, 0.018);

  // Klingelbrett
  const { spot } = c;
  const k = Math.min(spot.w / 0.44, spot.h / 0.62, 1.12);
  const brett = new THREE.Group();
  brett.position.set(spot.x, spot.y, 0);
  brett.scale.setScalar(k);
  const platte = box(0.42, 0.6, 0.024, 0.01, metall(0xeef0ef, 0.42));
  platte.position.z = 0.012;
  brett.add(platte);
  for (const [x, y] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ] as const) {
    const s = drehen(
      [
        [0.0001, 0.004],
        [0.006, 0.003],
        [0.008, 0],
      ],
      metall(0xb9bebf, 0.3),
      16,
    );
    s.position.set(x * 0.19, y * 0.28, 0.024);
    brett.add(s);
  }
  const text = (s: string, an: boolean) =>
    c.keep(
      druck(384, 104, (g) => {
        g.fillStyle = an ? '#fff3cf' : '#fdfcf8';
        g.fillRect(0, 0, 384, 104);
        g.fillStyle = '#161616';
        satz(g, c.font, s, 24, 50, 336, 50);
      }),
    );
  const reihen = PARTEIEN.map(([name, sagt], i) => {
    const y = 0.21 - i * 0.105;
    const aus = text(name, false);
    const an = text(sagt, true);
    const mat = new THREE.MeshStandardMaterial({
      map: aus,
      emissiveMap: aus,
      emissive: 0xffdf9a,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const feld = mesh(new THREE.PlaneGeometry(0.262, 0.071), mat);
    feld.position.set(-0.045, y, 0.0275);
    const rahmen = box(0.274, 0.083, 0.006, 0.003, lack(0x2a3133, 0.5));
    rahmen.position.set(-0.045, y, 0.024);
    const ring = drehen(
      [
        [0.026, 0],
        [0.03, 0.004],
        [0.033, 0],
      ],
      metall(0x9aa1a2, 0.3),
    );
    ring.position.set(0.145, y, 0.024);
    const knopf = drehen(
      [
        [0.0001, 0.013],
        [0.018, 0.012],
        [0.0235, 0.008],
        [0.0245, 0],
      ],
      metall(0xf0f2f2, 0.2),
    );
    knopf.position.set(0.145, y, 0.024);
    brett.add(rahmen, feld, ring, knopf);
    return { y, aus, an, mat, knopf, at: -9 };
  });
  c.scene.add(brett);
  // Licht im Hausflur: scheint kurz auf die Wand.
  const licht = new THREE.PointLight(0xffc873, 0, 1.6, 1.5);
  licht.position.set(spot.x, spot.y, 0.4);
  c.scene.add(licht);

  let next = 1;
  let last = -9;
  const klingeln = (x: number, y: number, now: number) => {
    const lx = (x - spot.x) / k;
    const ly = (y - spot.y) / k;
    let i = next;
    if (Math.abs(lx) < 0.25 && Math.abs(ly) < 0.34)
      i = Math.min(4, Math.max(0, Math.round((0.21 - ly) / 0.105)));
    else next = (next + 1) % 5;
    reihen[i]!.at = last = now;
  };
  return {
    halt: {
      done: 2.4,
      update(t) {
        // Jemand hat die Tür zugemacht: Das Schild pendelt kurz aus und bleibt dabei lesbar.
        p.pose(pendel(t, 0.1, 0.022, 4.2, 1.3), 0, p.h / 2 + up, 0, 0.016);
        hangFree(p, 0.8, 0.18);
        p.g.updateMatrixWorld();
        links.set(p.g.localToWorld(loch.set(-hx, p.h / 2 - 0.022, 0.012)), haken);
        rechts.set(p.g.localToWorld(at.set(hx, p.h / 2 - 0.022, 0.012)), haken);
      },
    },
    light: { env: 0.6, sun: 3, gobo: 'laub' },
    touch: klingeln,
    invite: (_x, _y, now) => {
      reihen[1]!.at = last = now;
      next = 2;
    },
    update(t) {
      let glow = 0;
      for (const r of reihen) {
        const e = t - r.at;
        const an = r.at >= 0 && e > 0.12 && e < 2.6;
        r.knopf.position.z =
          0.024 -
          (r.at >= 0 ? smooth(span(e, 0, 0.06)) * (1 - smooth(span(e, 0.18, 0.32))) : 0) * 0.008;
        const hell = an ? 1 - smooth(span(e, 2.2, 2.6)) : 0;
        r.mat.map = r.mat.emissiveMap = an ? r.an : r.aus;
        r.mat.emissiveIntensity = hell * 0.7;
        glow = Math.max(glow, hell);
      }
      licht.intensity = glow * 0.16;
      const e = t - last;
      brett.rotation.z = last >= 0 && e < 0.5 ? zittern(e, 0.004, 90, 7) : 0;
      return last >= 0 && e < 2.8;
    },
  };
};

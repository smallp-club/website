import * as THREE from 'three';
import { lerp, smooth, span } from '../../Wall3d/stage';
import { box, FARBE, lack, mesh, metall } from '../bau';
import { corners, haltPunkte, SITZT } from '../halt/punkte';
import { makeGround } from '../ground';
import { makeStickers, stickerSize } from '../stickers';
import type { Build } from '../types';

/** Handtacker, flach auf der Wand: Nase oben, Hebel zum Drücken. Nullpunkt ist die Klammer. */
function tacker() {
  const o = new THREE.Group();
  const side = new THREE.Shape();
  // Seitenansicht: x läuft den Tacker entlang nach unten, y von der Wand weg.
  side.moveTo(-0.012, 0);
  side.lineTo(0.2, 0);
  side.quadraticCurveTo(0.212, 0.03, 0.2, 0.058);
  side.lineTo(0.17, 0.062);
  side.lineTo(0.15, 0.03);
  side.lineTo(0.06, 0.03);
  side.lineTo(0.045, 0.085);
  side.quadraticCurveTo(0.015, 0.1, -0.012, 0.08);
  const geo = new THREE.ExtrudeGeometry(side, {
    depth: 0.03,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.015);
  // x wird zu -y, y zu z, die Dicke zu x.
  geo.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  const body = mesh(geo, lack(FARBE.petrol, 0.32));
  const nose = box(0.044, 0.018, 0.07, 0.004, metall());
  nose.position.set(0, 0.012, 0.037);
  const lever = new THREE.Group();
  const bar = box(0.026, 0.21, 0.014, 0.006, metall(0xe2e5e5, 0.22));
  bar.position.y = -0.1;
  const pad = box(0.034, 0.1, 0.02, 0.009, lack(0x23282a, 0.6));
  pad.position.y = -0.17;
  lever.add(bar, pad);
  lever.position.set(0, 0.0, 0.098);
  o.add(body, nose, lever);
  o.scale.set(1.75, 1.35, 1.1);
  return { o, lever };
}

/** Helle Birke wie in einer Werkstatt. Sticker kleben. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'holz', {
    tint: 0xf4f7ff,
    tile: new THREE.Vector2(2.2, 1.1),
    bump: 0.8,
    panel: c.column,
  });
  const p = c.hang({ ...ground, press: 0.12, pins: 4 });
  const steel = metall(0xc9cdd0, 0.28);
  const tool = tacker();
  p.g.add(tool.o);
  const spots = corners(p, 0.034);
  const letzte = spots[1]!;
  const punkte = haltPunkte(
    p,
    spots.map((k, i) => {
      const clip = box(0.034, 0.0045, 0.004, 0.0018, steel);
      clip.rotation.z = [0.5, -0.45, 0.4, -0.55][i]!;
      return {
        ...k,
        object: clip,
        move(dt) {
          clip.visible = dt >= 0;
          clip.position.set(k.x, k.y, 0.0055);
        },
      };
    }),
  );
  const R = stickerSize(c.phone);
  const stickers = makeStickers(c.font, R);
  c.scene.add(stickers.group);
  stickers.textures.forEach(c.keep);
  return {
    halt: {
      done: SITZT + 0.8,
      update(t) {
        punkte.update(t);
        // Kommt gerade von oben, damit er nicht hinter dem Foto daneben verschwindet, setzt die eine Klammer und geht dort wieder raus.
        const inn = smooth(span(t, 0.35, SITZT - 0.12));
        const out = smooth(span(t, SITZT + 0.16, SITZT + 0.7));
        const away = 1 - inn + out;
        tool.o.visible = away < 1;
        if (!tool.o.visible) return;
        const push = 1 - smooth(span(Math.abs(t - SITZT), 0, 0.12));
        tool.o.position.set(
          letzte.x - away * 0.06,
          letzte.y + away * 0.95,
          0.012 + away * 0.35 + (1 - push) * 0.05,
        );
        tool.o.rotation.set(-away * 0.3, 0.4 - push * 0.2, 3.2);
        tool.lever.rotation.x = lerp(-0.34, -0.04, push);
      },
    },
    light: { env: 0.5, sun: 3.3, gobo: 'laub' },
    avoid: R * 380 + 3,
    touch: (x, y, now) => stickers.add(x, y, now),
    invite: (x, y, now) => stickers.add(x, y, now + 0.1),
    update: (t) => stickers.update(t),
  };
};

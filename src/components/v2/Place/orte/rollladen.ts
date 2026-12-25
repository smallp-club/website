import * as THREE from 'three';
import { corners, haltPunkte } from '../halt/punkte';
import { makeShutter, SLAT, slatRelief } from '../ground';
import type { Build } from '../types';
import { smooth, span } from '../../Wall3d/stage';

const L = 0.21;
const B = 0.062;

/** Klebestreifen: ein Ende sitzt, der Rest wird mit dem Finger angestrichen. */
function streifen(map: THREE.Texture) {
  const seg = 28;
  const geo = new THREE.PlaneGeometry(L, B, seg, 1);
  const flat = Float32Array.from(geo.getAttribute('position').array);
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  m.receiveShadow = m.castShadow = true;
  m.frustumCulled = false;
  return {
    m,
    bend(front: number) {
      const p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const s = flat[i * 3]! + L / 2;
        const d = Math.max(0, s - front);
        const R = 0.075;
        const a = Math.min(d / R, 1.15);
        const x = s - d + R * Math.sin(a) + (d - R * a) * Math.cos(a);
        p.setXYZ(
          i,
          x - L / 2,
          flat[i * 3 + 1]!,
          0.008 + R * (1 - Math.cos(a)) + (d - R * a) * Math.sin(a),
        );
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

/** Pulverbeschichtet und runtergelassen. Klopft man dagegen, federt das Blech. */
export const build: Build = async (c) => {
  const relief = c.keep(slatRelief());
  const tapes = await Promise.all(
    [0, 2, 3, 5].map((i) =>
      c.load(`/imagery/plakat/tape-${i}.webp`, true, THREE.ClampToEdgeWrapping),
    ),
  );
  const shutter = makeShutter(c.W + 0.3, c.H, 0x22666a);
  c.scene.add(shutter.mesh);
  const p = c.hang({ relief, tile: new THREE.Vector2(SLAT, SLAT), press: 0.3, pins: 4 });
  const halt = haltPunkte(
    p,
    corners(p, 0.02).map((k, i) => {
      const s = streifen(tapes[i]!);
      s.bend(L + 0.001);
      const o = new THREE.Group();
      o.add(s.m);
      // Quer über die Ecke, keiner ganz wie der andere.
      const turn = k.sx * k.sy * -0.78 + [0.1, -0.07, 0.05, -0.12][i]!;
      s.m.renderOrder = 3;
      o.rotation.z = turn;
      return {
        ...k,
        object: o,
        move(dt) {
          const near = smooth(span(dt, -0.5, -0.12));
          o.visible = dt > -0.5;
          o.position.set(k.x + (1 - near) * 0.35, k.y + (1 - near) * 0.3, (1 - near) * 0.5);
          if (dt < 0.7) s.bend(L * smooth(span(dt, -0.14, 0.34)) + 0.001);
        },
      };
    }),
  );
  return {
    halt,
    light: { env: 0.7, sun: 4.6, gobo: 'laub' },
    touch: (x, y) => shutter.hit.set(x, y, 0, 0.85),
    invite: (x, y) => shutter.hit.set(x, y, 0, 0.7),
    update(_, dt) {
      shutter.hit.z += dt;
      return shutter.hit.z < 2.4 && shutter.hit.w > 0;
    },
  };
};

import * as THREE from 'three';
import { makeBrush } from '@/components/v2/Wall3d/brush';
import { loosenCorner, makeSheet, makeWall, type Sheet3D } from '@/components/v2/Wall3d/materials';
import { softSun } from '@/components/v2/Wall3d/soft-shadow';
import { PX, lerp, smooth, span, type SceneFactory } from '@/components/v2/Wall3d/stage';

/** Wie lang ein Kapitelwechsel dauert, in Einheiten der Scrollstrecke. */
const INTRO = 0.45;
const STEP = 2.2;
const OUTRO = 0.25;

const paste: SceneFactory = (s) => {
  const { scene, camera, layout, tex, time } = s;
  const w = layout.w / PX;
  const h = layout.h / PX;
  const camY = layout.shift / PX;
  const W = layout.vw / PX;
  const H = layout.vh / PX;
  const small = w < 1.6;
  scene.background = new THREE.Color(0x0b0908);

  const wall = makeWall(W * 2.4, H * 2.4, tex, 0xc4aba0, new THREE.Vector2(w, h));
  scene.add(wall.mesh);

  // Altplakate, die am Rand noch hängen
  const spots: [number, number, number, number, number][] = small
    ? [[-0.55, 0.62, 0.5, 0.7, 0.62], [0.6, 0.5, 0.5, 0.66, 0.64], [-0.62, -0.7, 0.55, 0.6, 0.6], [0.6, -0.75, 0.5, 0.7, 0.62]]
    : [
        [-0.56, 0.5, 0.8, 1.05, 0.6], [-0.6, -0.1, 0.7, 0.95, 0.66], [-0.55, -0.6, 0.95, 0.8, 0.6],
        [0.57, 0.56, 0.9, 0.8, 0.63], [0.6, 0.02, 0.72, 1.0, 0.62], [0.55, -0.55, 0.85, 1.05, 0.64],
        [-0.2, 0.64, 1.0, 0.6, 0.66], [0.22, -0.66, 1.0, 0.6, 0.64],
      ];
  spots.forEach(([x, y, sw, sh, torn], i) => {
    const map = s.scraps[i % s.scraps.length];
    if (!map) return;
    const old = makeSheet(map, sw, sh, tex, { seed: 3.7 + i * 5.3, torn: torn - 0.12, segments: 24, time, crease: 0.9 });
    const g = new THREE.Group();
    for (let c = 0; c < 4; c++) loosenCorner(old, x * w, y * h, c, 0.1 + ((i + c) % 3) * 0.04, [{ x: 0, w, h }]);
    g.add(old.mesh);
    // Alle Reste bleiben hinter dem Kontaktschatten des ersten Bogens (z = 0,005).
    // Auf gleicher Höhe flimmert die Kante.
    g.position.set(x * w, y * h, 0.0003 * i - 0.0026);
    g.rotation.z = (((i * 37) % 11) - 5) * 0.012;
    scene.add(g);
  });

  const tilts = [-0.011, 0.007, -0.006, 0.008];
  const sheets: Sheet3D[] = s.posters.map((map, i) => {
    const sheet = makeSheet(map, w, h, tex, { seed: 1.3 + i * 7.9, paper: i % 2 ? 'b' : 'a', segments: small ? 72 : 120, time, crease: 0.42 });
    const g = new THREE.Group();
    g.position.set([0, 0.012, -0.012, 0.006][i] ?? 0, [0, -0.01, 0.01, -0.006][i] ?? 0, 0.004 + i * 0.006);
    g.rotation.z = tilts[i] ?? 0;
    g.add(sheet.shadow, sheet.mesh);
    scene.add(g);
    return sheet;
  });

  const key = new THREE.SpotLight(0xffeeda, 4.4, 0, 0.62, 1, 0);
  key.position.set(-W * 0.55 - 0.9, H * 0.5 + 1.1, 2.5);
  key.target.position.set(0.1, -0.1, 0);
  key.castShadow = true;
  const far = key.position.length();
  key.angle = Math.atan((Math.max(w, h) * 0.78) / far) + 0.12;
  softSun(key, 2 * far * Math.tan(key.angle), small ? 1024 : 1536);
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0x9cc0dd, 0.42);
  fill.position.set(3, 1, 5);
  scene.add(fill);
  scene.environmentIntensity = 0.5;

  const brush = makeBrush(small ? 2600 : 5200);
  const k = small ? 0.62 : Math.min(1.15, w / 2.3);
  brush.group.scale.setScalar(k);
  scene.add(brush.group);
  const parked = -H * 0.5 - 0.7 * k;

  const total = INTRO + STEP * (sheets.length - 1) + OUTRO;

  /** Hin und her, dabei nach unten. Liefert Ort, Klebefront und Neigung. */
  const stroke = (p: number, n: number) => {
    const a = p * Math.PI * n - Math.PI / 2;
    const dir = Math.cos(a);
    const x = Math.sin(a) * (w / 2 - 0.16 * k);
    const front = p * (h + 0.34) - 0.02;
    const tilt = -dir * (h / n) * 0.85;
    return { x, y: h / 2 - (front + (tilt * x) / w), front, tilt, dir };
  };

  const hold = { x: 0, y: parked, dir: 0, press: 0 };
  return {
    update(progress, now, pointer) {
      const t = progress * total - INTRO;
      hold.y = parked;
      hold.x = w * 0.2;
      hold.dir = 0;
      hold.press = 0;
      let busy = 0;
      wall.wet.value.z = 0;

      sheets.forEach((sheet, i) => {
        const u = sheet.u;
        const g = sheet.mesh.parent as THREE.Group;
        const l = (t - (i - 1) * STEP) / STEP; // eigener Ablauf 0 bis 1
        const enter = i === 0 ? 1 : span(l, 0.25, 0.4);
        const on = i === 0 ? 1 : span(l, 0.41, 0.72);
        const dry = i === 0 ? 1 : span(l, 0.72, 0.9);
        g.visible = enter > 0;
        const e = 1 - Math.pow(1 - enter, 3);
        sheet.mesh.position.set(0, (1 - e) * (H * 0.5 + h * 0.62), (1 - e) * 0.55);
        sheet.mesh.rotation.x = (1 - e) * -0.16;
        sheet.shadow.visible = on > 0;
        if (on >= 1) {
          // Weiterlaufen statt springen: die letzten Blasen ziehen sich glatt.
          u.uFront.value = h + 0.32 + dry * h * 2;
          u.uTilt.value = 0;
        } else {
          const st = stroke(on, 5);
          u.uFront.value = Math.max(0, st.front) * (on > 0 ? 1 : 0);
          u.uTilt.value = on > 0 ? st.tilt : 0;
        }
        const st = stroke(on, 5);
        u.uFlutter.value = enter > 0 && on < 1 ? 1 - on * 0.5 : 0;
        u.uFresh.value = i === 0 ? 0.1 : lerp(1, 0.12, dry);
        // Lose Ecken werden mit angekleistert, bevor der nächste Bogen kommt.
        const loose = dry * (i < sheets.length - 1 ? 1 - smooth(span(l - 1, 0.02, 0.2)) : 1);
        u.uCorner.value.set(0, 0, i % 2 ? 0.1 * loose : 0, i % 2 ? 0 : 0.13 * loose);
        u.uWet.value.set(st.front, st.tilt, i > 0 && on > 0 ? 1 - smooth(dry) * 0.96 : 0);

        if (i > 0 && l > 0 && l < 1) {
          // Erst Kleister auf den alten Bogen, dann den neuen anbürsten.
          const glue = span(l, 0.03, 0.21);
          const prev = sheets[i - 1];
          const gs = stroke(glue, 4);
          if (prev && glue > 0) {
            prev.u.uWet.value.set(gs.front, gs.tilt, 1);
            wall.wet.value.set(gs.front, gs.tilt, 1 - dry);
          }
          const b = l < 0.3 ? gs : st;
          const inn = l < 0.3 ? span(l, 0, 0.05) * (1 - span(l, 0.205, 0.255)) : span(l, 0.32, 0.41) * (1 - span(l, 0.715, 0.79));
          hold.x = b.x;
          // Erst vor dem hängenden Bogen hoch, dann ansetzen.
          hold.y = lerp(parked, b.y, smooth(span(inn, 0, 0.72)));
          hold.dir = b.dir;
          hold.press = smooth(span(inn, 0.68, 1));
          busy = smooth(span(l, 0, 0.12)) * (1 - smooth(span(l, 0.68, 0.86)));
        }
      });

      const v = hold.dir * hold.press;
      brush.group.position.set(hold.x, hold.y, lerp(0.62, 0.035, hold.press));
      brush.head.rotation.set(-0.12 + 0.05 * hold.press, v * 0.1, -v * 0.1);
      brush.drag.set(-v * 0.04, 0.02 * hold.press);
      brush.press.value = hold.press;
      const px = hold.x * 0.35 + w * 0.12;
      brush.aim((px - hold.x) / k, (-H * 0.5 - 1.1 - hold.y) / k, (small ? 2 : 1.15) / k);
      brush.group.visible = hold.y > parked + 0.01;

      // Beim Lesen steht die Kamera gerade, bei der Arbeit geht sie mit.
      const side = Math.sin(t * 1.4) * 0.34 * busy;
      camera.position.set(side + pointer.x * 0.1, camY - 0.16 * busy + pointer.y * 0.06, s.distance * (1 - 0.05 * busy));
      camera.lookAt(side * 0.2, camY, 0);
      key.intensity = 4.4 + Math.sin(now * 0.7) * 0.03;
      return { open: false, rest: 'breeze' };
    },
  };
};
export default paste;

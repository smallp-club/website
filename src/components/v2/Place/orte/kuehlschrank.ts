import * as THREE from 'three';
import { anflug, box, drehen, FARBE, lack, metall, zittern } from '../bau';
import { makeDrops } from '../drops';
import { addWall } from '../ground';
import { corners, haltPunkte } from '../halt/punkte';
import type { Build } from '../types';

const WORT = 'nomeasurenopressure';
const BUNT = [FARBE.koralle, FARBE.petrol, FARBE.gelb, 0x2f9e7d, 0x4f7fc4];
/** So viele Schichten geben einem Buchstaben seine Dicke. */
const SCHICHT = 10;

/** Kühlschranktür. Jeder Tipp bringt den nächsten Buchstaben, zusammen ergeben sie einen Satz. */
export const build: Build = async (c) => {
  const tuer = new THREE.MeshPhysicalMaterial({
    color: 0xf3eee1,
    roughness: 0.3,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
  });
  // Lack ist nie ganz eben: Spiegelungen laufen eine Spur in Wellen.
  tuer.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace(
        '#include <normal_fragment_maps>',
        'normal = normalize(normal + vec3(sin(vW.x * 5. + vW.y * 2.) * .008, sin(vW.y * 6. - vW.x) * .008, 0.));',
      );
  };
  tuer.customProgramCacheKey = () => 'smallp-ort-kuehl';
  addWall(c, tuer);
  // Gefrierfach oben, Türkante und Griff rechts: sonst wäre es nur eine Wand.
  const gummi = lack(0x4a4f4e, 0.8);
  const naht = (w: number, h: number, x: number, y: number) => {
    const o = new THREE.Group();
    const quer = w > h;
    o.add(box(w, h, 0.004, 0.0015, gummi));
    // Die runde Kante der Türen fängt links und rechts der Fuge das Licht.
    for (const s of [-1, 1]) {
      const wulst = box(quer ? w : 0.022, quer ? 0.022 : h, 0.012, 0.006, tuer);
      wulst.position.set(quer ? 0 : s * 0.0135, quer ? s * 0.0135 : 0, 0);
      o.add(wulst);
    }
    o.position.set(x, y, 0.001);
    c.scene.add(o);
  };
  const none = c.keep(new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1));
  none.needsUpdate = true;
  const p = c.hang({
    relief: none,
    tile: new THREE.Vector2(1, 1),
    press: 0,
    contact: 0.7,
    pins: 4,
  });
  // Die Fuge liegt immer zwischen Seitenname und Plakat, nie hinter der Schrift.
  const oben = p.g.position.y + p.h / 2 + 0.05;
  naht(c.W + 0.3, 0.007, 0, oben);
  const rand = c.column ? Math.min(c.W / 2 - 0.05, c.column) : 0;
  if (rand) {
    naht(0.007, c.H, rand, -c.H / 2 + oben);
  }
  // Der Griff steht nur da, wo rechts neben dem Plakat Tür frei bleibt.
  if (rand - 0.12 > p.g.position.x + p.w / 2) {
    const chrom = metall(0xf4f6f6, 0.12);
    const griff = new THREE.Group();
    const stange = box(0.034, 0.46, 0.022, 0.011, chrom);
    stange.position.z = 0.062;
    griff.add(stange);
    for (const s of [-1, 1]) {
      const fuss = box(0.03, 0.05, 0.062, 0.01, chrom);
      fuss.position.set(0, s * 0.19, 0.03);
      griff.add(fuss);
    }
    griff.position.set(rand - 0.085, -0.62, 0);
    c.scene.add(griff);
  }
  const farben = [FARBE.koralle, FARBE.petrol, FARBE.gelb, FARBE.weiss];
  const halt = haltPunkte(
    p,
    corners(p, c.phone ? 0.036 : 0.044).map((k, i) => {
      const o = drehen(
        [
          [0.0001, 0.0155],
          [0.02, 0.015],
          [0.0245, 0.0115],
          [0.0255, 0.006],
          [0.0255, 0],
        ],
        lack(farben[i]!, 0.22),
      );
      o.scale.setScalar(c.phone ? 0.86 : 1);
      return {
        ...k,
        object: o,
        move(dt) {
          // Erst in der Hand, dann reißt es ihn auf den letzten Zentimetern ran.
          const hand = 1 - Math.min(1, Math.max(0, 1 + (dt + 0.07) / 0.4));
          const zug = 1 - anflug(dt, 0.07);
          o.visible = dt > -0.47;
          o.position.set(
            k.x + hand * 0.16,
            k.y + hand * 0.24,
            0.004 + zug * 0.05 + hand * 0.55 + Math.abs(zittern(dt, 0.004, 90, 20)),
          );
        },
      };
    }),
  );

  // Magnetbuchstaben: gleiche Form in Schichten gestapelt, vorn rund, seitlich dunkler.
  const S = c.phone ? 0.22 : 0.29;
  const plane = new THREE.PlaneGeometry(S, S);
  const letters = [...new Set(WORT)];
  const form = new Map(
    letters.map((l) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 160;
      const g = cv.getContext('2d');
      if (g) {
        g.font = `700 138px ${c.font}`;
        g.textAlign = 'center';
        g.lineJoin = 'round';
        // Weicher Rand: Jede Schicht schneidet ihn woanders ab, so entsteht die runde Kante.
        const y = l === 'p' ? 96 : 118;
        for (const [breite, wert] of [
          [9, 90],
          [6, 135],
          [3.5, 180],
          [1.5, 220],
        ] as const) {
          g.strokeStyle = `rgb(${wert},${wert},${wert})`;
          g.lineWidth = breite;
          g.strokeText(l, 80, y);
        }
        g.fillStyle = '#fff';
        g.fillText(l, 80, y);
      }
      const t = c.keep(new THREE.CanvasTexture(cv));
      t.anisotropy = 4;
      return [l, t] as const;
    }),
  );
  const kinds = [...WORT].map((l, i) => {
    const o = new THREE.Group();
    const base = new THREE.Color(BUNT[(i * 3) % BUNT.length]!);
    for (let s = 0; s < SCHICHT; s++) {
      const top = s === SCHICHT - 1;
      // Die vorletzte Lage schaut als heller Grat heraus, darunter liegt die Seite im Schatten.
      const grat = s === SCHICHT - 2;
      const m = new THREE.Mesh(
        plane,
        new THREE.MeshStandardMaterial({
          alphaMap: form.get(l)!,
          alphaTest: top ? 0.78 : grat ? 0.58 : 0.3,
          color: top
            ? base
            : grat
              ? base.clone().lerp(new THREE.Color(0xffffff), 0.35)
              : base.clone().multiplyScalar(0.55 + (s / SCHICHT) * 0.2),
          roughness: 0.28,
        }),
      );
      m.position.z = 0.002 + s * 0.0032;
      o.add(m);
    }
    return o;
  });
  const drops = makeDrops(kinds, { max: 30, time: 0.5 }, (o, t, n) => {
    const hand = 1 - Math.min(1, t / 0.55);
    const zug = 1 - anflug(t - 0.7, 0.16);
    const nach = t > 0.7 ? Math.exp(-(t - 0.7) * 14) * Math.sin((t - 0.7) * 60) : 0;
    o.position.z = (n % 30) * 0.0004 + hand * 0.3 + zug * 0.05 + Math.abs(nach) * 0.004 * (1 - t);
    o.rotation.z = Math.sin(n * 2.9) * 0.24 + hand * 0.6 + nach * 0.08 * (1 - t);
  });
  c.scene.add(drops.group);
  const R = (S / 2) * 380;
  return {
    halt,
    light: { env: 0.6, sun: 2.7, gobo: 'fenster' },
    avoid: R * 1.25,
    touch: (x, y, now) => drops.add(x, y, now),
    invite(x, y, now) {
      const d = S * 0.6;
      drops.add(x - d / 2, y, now);
      drops.add(x + d / 2, y - 0.01, now + 0.35);
    },
    update: (t) => drops.update(t),
  };
};

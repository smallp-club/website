import * as THREE from 'three';
import { lerp, smooth, span } from '../../Wall3d/stage';
import { NOISE } from '../../Wall3d/materials';
import { anflug, drehen, FARBE, lack, zittern } from '../bau';
import { addWall } from '../ground';
import { corners, haltPunkte } from '../halt/punkte';
import type { Build } from '../types';

/** Breite einer Rille in Metern. */
const RILLE = 0.034;

/** Rillenglas: Dahinter steht jemand. Man sieht, dass da wer ist, und nie, wer. */
function glas(time: THREE.IUniform<number>) {
  const u = {
    uTime: time,
    /** xy Kopfmitte, z Winken, w Größe */
    uWer: { value: new THREE.Vector4(0, -0.6, 0, 1) },
  };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.)).xy;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${NOISE}
         uniform float uTime; uniform vec4 uWer; varying vec2 vW;
         float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
         float soft(float d, float s){ return smoothstep(s, -s, d); }
         // Das Zimmer dahinter, so unscharf wie durch Milch.
         vec3 zimmer(vec2 p){
           vec3 c = mix(vec3(.80, .89, .86), vec3(.93, .95, .91), smoothstep(-2.2, .2, p.y));
           c = mix(c, vec3(1., .985, .93), soft(max(abs(p.x + .2) - .5, abs(p.y + .5) - .55), .4) * .75);
           float blatt = fbm(p * vec2(2.6, 1.7) + 8.) * smoothstep(-.3, -1.6, p.y);
           c = mix(c, vec3(.62, .78, .68), smoothstep(.3, .55, blatt) * .5);
           vec2 q = (p - uWer.xy) / uWer.w;
           float wipp = sin(uTime * 1.1) * .012;
           q.x -= wipp;
           float s = .055;
           float rumpf = soft(cap(q, vec2(0., -.52), vec2(0., -6.), .3), s);
           float arm = soft(cap(q, vec2(.27, -.46), mix(vec2(.36, -.95), vec2(.5, -.2), uWer.z), .085), s);
           float hand = soft(cap(q, mix(vec2(.37, -1.), vec2(.52, -.12), uWer.z), mix(vec2(.38, -1.2), vec2(.52 + sin(uTime * 9.) * .1 * uWer.z, .13), uWer.z), .07), s);
           float hals = soft(cap(q, vec2(0., -.1), vec2(0., -.3), .075), s);
           float kopf = soft(length((q - vec2(0., .02)) * vec2(1.12, .92)) - .15, s);
           float haar = soft(length((q - vec2(0., .08)) * vec2(1.05, 1.1)) - .165, s) * smoothstep(-.02, .07, q.y);
           c = mix(c, vec3(.95, .63, .52), max(rumpf, arm) * .86);
           c = mix(c, vec3(.86, .68, .56), max(max(hals, kopf), hand) * .9);
           c = mix(c, vec3(.45, .38, .34), haar * .85);
           return c;
         }`,
      )
      .replace(
        '#include <map_fragment>',
        `float r = vW.x / ${RILLE}; float id = floor(r), f = fract(r) - .5;
         // Jede Rille ist eine kleine Linse: Sie zeigt ihren Ausschnitt seitenverkehrt.
         float lx = (id + .5) * ${RILLE} - f * .17;
         float y = vW.y + (vn(vec2(id * 3.7, vW.y * 5.)) - .5) * .02;
         vec3 bild = zimmer(vec2(lx, y));
         diffuseColor.rgb = bild * .3;
         float kante = smoothstep(.5, .4, abs(f));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        'normal = normalize(normal + vec3(f * 1.25, 0., 0.));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += bild * bild * mix(.36, .66, kante);',
      );
  };
  mat.customProgramCacheKey = () => 'smallp-ort-glas';
  return { mat, wer: u.uWer.value };
}

/** Saugnapf mit Knopf. */
function saugnapf() {
  const o = new THREE.Group();
  const gummi = new THREE.MeshStandardMaterial({
    color: 0xdff3ee,
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const teller = drehen(
    [
      [0.041, 0],
      [0.036, 0.006],
      [0.022, 0.014],
      [0.012, 0.02],
      [0.0001, 0.021],
    ],
    gummi,
  );
  const knopf = drehen(
    [
      [0.008, 0.016],
      [0.0075, 0.026],
      [0.014, 0.031],
      [0.0155, 0.037],
      [0.012, 0.043],
      [0.0001, 0.045],
    ],
    lack(FARBE.petrol, 0.25),
  );
  o.add(teller, knopf);
  return o;
}

export const build: Build = async (c) => {
  const { mat, wer } = glas(c.time);
  addWall(c, mat);
  const none = c.keep(new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1));
  none.needsUpdate = true;
  const p = c.hang({
    relief: none,
    tile: new THREE.Vector2(1, 1),
    press: 0,
    contact: 0.5,
    pins: 4,
  });
  const S = c.phone ? 0.72 : 0.95;
  const { spot } = c;
  const ziel = new THREE.Vector2(spot.x - (c.phone ? 0 : 0.16), spot.y);
  // Kommt von rechts ins Bild und bleibt neben dem Text stehen.
  wer.set(c.W / 2 + 0.7, spot.y, 0, c.phone ? 0.62 : 0.95);
  let wave = -9;
  const grenze = (x: number) =>
    Math.min(c.W / 2 - (c.phone ? 0.3 : 0.62), Math.max(c.phone ? -c.W / 2 + 0.2 : 0.1, x));
  return {
    halt: haltPunkte(
      p,
      corners(p, c.phone ? 0.03 : 0.036).map((k) => {
        const o = saugnapf();
        o.scale.setScalar(S);
        return {
          ...k,
          object: o,
          move(dt) {
            const e = anflug(dt, 0.36);
            o.visible = dt > -0.36;
            // Halb auf dem Papier, halb auf dem Glas: So hält er wirklich.
            o.position.set(k.x + k.sx * 0.024, k.y + k.sy * 0.024, 0.004 + (1 - e) * 0.7);
            const druck = dt > 0 ? Math.exp(-dt * 9) * Math.cos(dt * 34) : 0;
            o.scale.set(S * (1 + druck * 0.16), S * (1 + druck * 0.16), S * (1 - druck * 0.45));
            o.rotation.z = zittern(dt, 0.1);
          },
        };
      }),
    ),
    light: { env: 0.8, sun: 1.5, gobo: 'laub' },
    point(x) {
      ziel.x = grenze(x);
    },
    touch(x, _y, now) {
      ziel.x = grenze(x);
      wave = now;
    },
    invite(_x, _y, now) {
      wave = now;
    },
    update(t, dt) {
      const k = 1 - Math.exp(-dt * 1.9);
      const rest = t > 1.2 ? ziel.x - wer.x : 0;
      wer.x += rest * k;
      wer.y = spot.y + Math.abs(Math.sin(wer.x * 9)) * Math.min(0.03, Math.abs(rest) * 0.12);
      const e = t - wave;
      wer.z = lerp(0, 1, smooth(span(e, 0, 0.35)) * (1 - smooth(span(e, 1.9, 2.4))));
      return Math.abs(rest) > 0.01 || (wave >= 0 && e < 2.5);
    },
  };
};

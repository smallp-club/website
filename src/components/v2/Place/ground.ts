import * as THREE from 'three';
import { NOISE } from '../Wall3d/materials';
import type { Ctx } from './types';

interface GroundOptions {
  tint: THREE.ColorRepresentation;
  /** Farbe und gepacktes Relief: rot und grün Neigung, blau Rauheit. Spart ein Bild. */
  color?: THREE.Texture;
  relief?: THREE.Texture;
  /** Größe einer Texturkachel in Metern. */
  tile?: THREE.Vector2;
  bump?: number;
  roughness?: number;
  /** Senkrechte Fugen: in der Mitte und in diesem Abstand links und rechts, in Metern. */
  panel?: number;
  /** Dampf auf der Fläche: weiß = beschlagen. Deckt `size` ab, von der Oberkante der Wand nach unten. */
  fog?: { map: THREE.Texture; size: THREE.Vector2 };
  /** Kreide auf der Fläche: dunkel gezeichnet, hell gemalt. Lage wie `fog`. */
  chalk?: { map: THREE.Texture; size: THREE.Vector2 };
  /** Runde Ankerlöcher im Beton, in Metern. */
  holes?: THREE.Vector2[];
  vertex?: (sh: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => void;
  key: string;
}

/** Untergrund für Flächen, die zur Kamera zeigen. */
export function groundMaterial(opt: GroundOptions) {
  const mat = new THREE.MeshStandardMaterial({ color: opt.tint, roughness: opt.roughness ?? 1 });
  if (opt.color) mat.defines = { ...mat.defines, ORT_MAP: '' };
  if (opt.panel) mat.defines = { ...mat.defines, ORT_PANEL: '' };
  if (opt.fog) mat.defines = { ...mat.defines, ORT_FOG: '' };
  if (opt.chalk) mat.defines = { ...mat.defines, ORT_CHALK: '' };
  if (opt.holes?.length) mat.defines = { ...mat.defines, ORT_HOLES: opt.holes.length };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uHoles: { value: opt.holes ?? [] },
      uColor: { value: opt.color ?? null },
      uRelief: { value: opt.relief ?? null },
      uTile: { value: opt.tile ?? new THREE.Vector2(1, 1) },
      uBump: { value: opt.bump ?? 1 },
      uPanel: { value: opt.panel ?? 1 },
      uFog: { value: (opt.fog ?? opt.chalk)?.map ?? null },
      uFogSize: { value: (opt.fog ?? opt.chalk)?.size ?? new THREE.Vector2(1, 1) },
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
       vec4 wp = vec4(transformed, 1.);
       #ifdef USE_INSTANCING
         wp = instanceMatrix * wp;
       #endif
       vW = (modelMatrix * wp).xy;`,
      );
    opt.vertex?.(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${NOISE}
         uniform sampler2D uColor, uRelief, uFog; uniform float uBump, uPanel; uniform vec2 uTile, uFogSize; varying vec2 vW;
         #ifdef ORT_HOLES
           uniform vec2 uHoles[ORT_HOLES];
         #endif`,
      )
      .replace(
        '#include <map_fragment>',
        `vec2 lean = vec2(0.); float rough = roughness; float fogged = 0.;
         vec2 guv = vW;
         #ifdef ORT_PANEL
           // Jede Platte ist ein anderes Stück Holz.
           float id = floor(vW.x / uPanel);
           guv += vec2(h21(vec2(id, 3.)), h21(vec2(id, 9.))) * 7.;
         #endif
         #ifdef ORT_MAP
           // Ableitungen von vW, sonst zeigt der Sprung an der Fuge eine Naht.
           vec3 rel = textureGrad(uRelief, guv / uTile, dFdx(vW) / uTile, dFdy(vW) / uTile).xyz;
           diffuseColor.rgb *= textureGrad(uColor, guv / uTile, dFdx(vW) / uTile, dFdy(vW) / uTile).rgb;
           lean = (rel.xy * 2. - 1.) * uBump; rough *= rel.z;
         #endif
         #ifdef ORT_PANEL
           // Sie liegen eine Spur verschieden im Licht, dazwischen eine feine Schattenfuge.
           float f = (fract(vW.x / uPanel) - .5) * uPanel;
           float gap = uPanel * .5 - abs(f);
           diffuseColor.rgb *= (.96 + .08 * h21(vec2(id, 1.))) * (1. - smoothstep(.0045, .0018, gap) * .8);
           lean.x += (h21(vec2(id, 5.)) - .5) * .05 + sign(f) * smoothstep(.009, .004, gap) * .5;
         #endif
         #ifdef ORT_FOG
           vec2 fuv = vW / uFogSize + vec2(.5, 1.);
           fogged = texture2D(uFog, fuv).r * (.72 + .4 * fbm(vW * 2.2 + 4.));
           float drops = smoothstep(.62, .8, vn(vW * 210.)) * fogged;
           lean = mix(lean, lean * .35, fogged) + drops * .1;
           rough = mix(rough, .52, min(1., fogged));
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .9), min(.6, fogged * .58));
         #endif
         #ifdef ORT_CHALK
           vec2 cuv = vW / uFogSize + vec2(.5, 1.);
           float line = 1. - texture2D(uFog, cuv).r;
           // Kreide greift nur auf den Höhen der Fläche.
           float grain = vn(vW * 260.) * .6 + vn(vW * 90.) * .4;
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .92, .88), smoothstep(.25, .75, line * (.55 + grain * .9)) * .92);
           // Schlieren vom letzten Abwischen
           float swipe = fbm(vec2(vW.x * 1.3 + vW.y * .5, vW.y * 5.) + 3.);
           diffuseColor.rgb += vec3(.05, .06, .055) * smoothstep(.42, .8, swipe);
         #endif
         #ifdef ORT_HOLES
           for (int i = 0; i < ORT_HOLES; i++) {
             vec2 hd = vW - uHoles[i]; float hr = length(hd);
             float dish = smoothstep(.0225, .019, hr);
             lean += hd / max(hr, .001) * -smoothstep(.026, .02, hr) * smoothstep(.006, .016, hr) * 1.1;
             // Licht von oben links: Der Rand dort liegt im Schatten.
             diffuseColor.rgb *= 1. - dish * (.42 + .3 * clamp(dot(hd, vec2(-.7, .7)) / .02, -1., 1.));
           }
         #endif
         diffuseColor.rgb *= .97 + .06 * fbm(vW * .9 + 5.);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, .06, 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + vec3(lean, 0.));');
  };
  mat.customProgramCacheKey = () => `smallp-ort-${opt.key}`;
  return mat;
}

/** Glatte Wand aus einem der Oberflächenbilder. Gibt zurück, was das Plakat davon spüren soll. */
export async function makeGround(
  c: Ctx,
  image: string,
  opt: Omit<GroundOptions, 'color' | 'relief' | 'key'> & { tile: THREE.Vector2 },
) {
  const [color, relief] = await Promise.all([
    c.load(`orte/${image}-farbe.webp`, true),
    c.load(`orte/${image}-relief.webp`),
  ]);
  const mat = groundMaterial({
    ...opt,
    color,
    relief,
    key: `${image}${opt.panel ? '-fugen' : ''}${opt.fog ? '-dampf' : ''}${opt.holes?.length ?? ''}`,
  });
  addWall(c, mat);
  return { relief, tile: opt.tile };
}

export function addWall(c: Ctx, mat: THREE.Material) {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(c.W + 0.3, c.H + 0.3), mat);
  wall.position.y = -c.H / 2;
  wall.receiveShadow = true;
  wall.userData.wall = true;
  c.scene.add(wall);
  return wall;
}

/** Höhe einer Rollladenlamelle in Metern. */
export const SLAT = 0.112;
const slatZ = (t: number) =>
  0.016 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06) / 0.94))), 0.5);

/** Neigung der Lamellen als Textur, damit sich das Blech durchs Papier drückt. */
export function slatRelief(): THREE.DataTexture {
  const n = 64;
  const d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const slope = (slatZ(t + 0.03) - slatZ(t - 0.03)) / (0.06 * SLAT);
    d.set([128, Math.round(128 - Math.max(-1, Math.min(1, slope)) * 120), 200, 255], i * 4);
  }
  const t = new THREE.DataTexture(d, 1, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Rollladen aus echten Lamellen. Ein Schlag läuft als Welle durchs Blech. */
export function makeShutter(w: number, h: number, tint: THREE.ColorRepresentation) {
  const hit = { value: new THREE.Vector4(0, 0, 9, 0) };
  const geo = new THREE.PlaneGeometry(w, SLAT, 32, 14);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setZ(i, slatZ(pos.getY(i) / SLAT + 0.5));
  geo.computeVertexNormals();
  const mat = groundMaterial({
    tint,
    roughness: 0.42,
    key: 'blech',
    vertex: (sh) => {
      sh.uniforms.uHit = hit;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform vec4 uHit;
           // Kippwinkel einer Lamelle: Der Schlag läuft von Lamelle zu Lamelle und klingt aus.
           float rattle(vec2 p){
             float d = distance(p, uHit.xy); float t = uHit.z - d * .28;
             return t < 0. ? 0. : uHit.w * exp(-t * 3.4 - d * 1.15) * sin(t * 27.);
           }`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
           float tip = rattle(vec2(position.x, instanceMatrix[3].y));
           objectNormal = normalize(vec3(objectNormal.x, objectNormal.y - tip, objectNormal.z));`,
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.z += tip * position.y * .5;',
        );
    },
  });
  // Nullpunkt ist die Oberkante. Reihen liegen auf dem Raster der Textur, damit
  // Blech und Abdruck im Papier zusammenpassen.
  const n = Math.ceil(h / SLAT) + 2;
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.makeTranslation(0, (0.5 - i) * SLAT, -0.016));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.wall = true;
  return { mesh, hit: hit.value };
}

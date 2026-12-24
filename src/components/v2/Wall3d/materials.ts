import * as THREE from 'three';

/** Eine Texturkachel Mauerwerk misst 1,5 m, sie hat 16 Lagen. */
export const TILE = 1.5;

export interface WallTextures {
  brick: THREE.Texture;
  brickN: THREE.Texture;
  brickArm: THREE.Texture;
  paperA: THREE.Texture;
  paperB: THREE.Texture;
}

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
`;

/**
 * Papier als dehnfreier Bogen: Was angedrückt ist, liegt an der Wand. Ab der
 * Klebefront löst es sich im Radius, hängt nach vorn und fällt durch sein
 * Gewicht wieder ins Lot. Ecken rollen sich um eine Diagonale.
 */
const DEFORM = /* glsl */ `
uniform vec2 uSize;
uniform float uFront, uTilt, uTime, uFlutter, uSeed, uFresh;
uniform vec4 uCorner;
float frontAt(float x){ return max(0., uFront + uTilt * x / uSize.x); }
vec3 curl(vec3 q, vec2 p, vec2 c, float len, float wind){
  if (len <= 0.) return q;
  vec2 dir = normalize(-c * vec2(1., .72));
  float v = len - dot(p - c * uSize * .5, dir);
  if (v <= 0.) return q;
  float R = len * .62;
  float am = 1.25 + wind;
  float a = min(v / R, am);
  float along = R * sin(a) + (v - R * a) * cos(a);
  q.xy += -dir * (along - v);
  q.z += R * (1. - cos(a)) + (v - R * a) * sin(a);
  return q;
}
vec3 deform(vec2 p){
  float s = uSize.y * .5 - p.y;
  float F = frontAt(p.x);
  vec3 q = vec3(p, .003);
  if (s <= F) {
    // An der Klebekante beginnt jede Blase bei null, sonst reißt die Fläche auf.
    float fresh = smoothstep(0., .16, F - s) * exp(-(F - s) * 4.) * uFresh;
    float n = fbm(vec2(p.x * 6. + uSeed, p.y * 2.4 + uSeed));
    q.z += max(n - .42, 0.) * .065 * fresh;
  } else {
    float u = s - F, du = u / 16., y = 0., z = 0.;
    float rem = smoothstep(0., .45, uSize.y - F);
    for (int i = 0; i < 16; i++) {
      float a = (float(i) + .5) * du;
      float th = 1.2 * rem * (1. - exp(-a / .07)) * exp(-a / .42);
      y += cos(th) * du; z += sin(th) * du;
    }
    q.y = uSize.y * .5 - F - y;
    float w = smoothstep(0., .6, u);
    q.z += z + w * (.35 + uFlutter) * (sin(p.x * 2.6 + uTime * 1.5 + uSeed + s * 1.4) * .05 + sin(p.x * 6.3 - uTime * 2.3 + s * 3.) * .014);
    q.x += w * sin(uTime * 1.1 + s * 1.7) * .01 * uFlutter;
  }
  float wind = (sin(uTime * 2.1 + uSeed) * .5 + sin(uTime * 5.3 + uSeed * 2.)* .22) * .22;
  q = curl(q, p, vec2(-1., 1.), uCorner.x, wind);
  q = curl(q, p, vec2(1., 1.), uCorner.y, wind);
  q = curl(q, p, vec2(-1., -1.), uCorner.z, wind);
  q = curl(q, p, vec2(1., -1.), uCorner.w, wind);
  return q;
}
`;

/** Schnittkante leicht ausgefranst, Altplakate großflächig gerissen. */
const EDGE = /* glsl */ `
uniform float uTorn, uFlat;
float tearAt(vec2 p){
  vec2 q = min(p + uSize * .5, uSize * .5 - p);
  float e = min(q.x, q.y) / min(uSize.x, uSize.y);
  return fbm(p * 2.3 + uSeed * 3.1) * .66 + fbm(p * 12. + uSeed) * .26 + smoothstep(0., .3, e) * .22;
}
bool cut(vec2 p, float tear){
  vec2 q = min(p + uSize * .5, uSize * .5 - p);
  float e = min(q.x, q.y);
  if (uFlat < .5 && e < .003 && e + (fbm(p * 34. + uSeed) - .5) * .0035 < .001) return true;
  return tear < uTorn;
}
`;

/** Nasser Kleister: xy = Front und Neigung, z = Menge. Trocknet, wenn z sinkt. */
const WET = /* glsl */ `
float wetAt(vec3 wet, vec2 p, vec2 size){
  if (wet.z <= 0.) return 0.;
  float s = size.y * .5 - p.y;
  float ragged = (fbm(vec2(p.x * 11., p.y * 2.5)) - .5) * .16;
  float inside = smoothstep(.07, -.03, abs(p.x) - size.x * .5 + ragged * .6) * smoothstep(-.09, .02, s + ragged) * smoothstep(size.y + .09, size.y - .02, s + ragged);
  return smoothstep(.05, -.05, s - (wet.x + wet.y * p.x / size.x) + ragged) * inside * wet.z;
}
float streak(vec2 p){ p.y += (vn(p * 2.1) - .5) * .16 + sin(p.x * 2.4) * .03; float k = .35 + .65 * vn(p * 3.7 + 9.); return .5 + k * ((vn(vec2(p.x * 2.6, p.y * 38.)) - .5) * .75 + (vn(vec2(p.x * 5., p.y * 96.)) - .5) * .4); }
`;

export interface PaperUniforms {
  [key: string]: THREE.IUniform;
  uSize: THREE.IUniform<THREE.Vector2>;
  uFront: THREE.IUniform<number>;
  uTilt: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
  uFlutter: THREE.IUniform<number>;
  uSeed: THREE.IUniform<number>;
  uFresh: THREE.IUniform<number>;
  uCorner: THREE.IUniform<THREE.Vector4>;
  uTorn: THREE.IUniform<number>;
  /** 1 = reiner Druck ohne Licht und Material, sieht aus wie eine normale Webseite. */
  uFlat: THREE.IUniform<number>;
  uWet: THREE.IUniform<THREE.Vector3>;
}

export interface Sheet3D {
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  u: PaperUniforms;
  w: number;
  h: number;
}

export function makeSheet(
  map: THREE.Texture,
  w: number,
  h: number,
  tex: WallTextures,
  opt: { seed: number; paper?: 'a' | 'b'; torn?: number; segments?: number; time: THREE.IUniform<number>; crease?: number; relief?: number; /** -1, wenn die Wand gegenüber hängt */ side?: 1 | -1; /** Ohne Glanz: spart bei vielen Lampen den größten Teil der Rechnung. */ matte?: boolean },
): Sheet3D {
  const u: PaperUniforms = {
    uSize: { value: new THREE.Vector2(w, h) },
    uFront: { value: h * 2 },
    uTilt: { value: 0 },
    uTime: opt.time,
    uFlutter: { value: 0 },
    uSeed: { value: opt.seed },
    uFresh: { value: 0 },
    uCorner: { value: new THREE.Vector4(0, 0, 0, 0) },
    uTorn: { value: opt.torn ?? 0 },
    uFlat: { value: 0 },
    uWet: { value: new THREE.Vector3(0, 0, 0) },
  };
  const extra = {
    uPaper: { value: opt.paper === 'b' ? tex.paperB : tex.paperA },
    uBrickN: { value: tex.brickN },
    uCrease: { value: opt.crease ?? 0.5 },
    uRelief: { value: opt.relief ?? 0.5 },
    uSide: { value: opt.side ?? 1 },
  };
  const seg = opt.segments ?? 110;
  const geo = new THREE.PlaneGeometry(w, h, Math.max(2, Math.round((seg * w) / Math.max(w, h))), Math.max(2, Math.round((seg * h) / Math.max(w, h))));
  const mat = opt.matte ? new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, extra);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${NOISE}${DEFORM}\nuniform float uSide; varying vec2 vP; varying vec2 vWall; varying vec3 vT; varying vec3 vB;`)
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 P0 = deform(position.xy);
         vec3 Tn = normalize(deform(position.xy + vec2(.006, 0.)) - P0);
         vec3 Bn = normalize(deform(position.xy + vec2(0., .006)) - P0);
         vec3 objectNormal = normalize(cross(Tn, Bn));
         vP = position.xy; vT = normalMatrix * Tn; vB = normalMatrix * Bn;
         vWall = (modelMatrix * vec4(P0, 1.)).xy * vec2(uSide, 1.);`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = P0;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${NOISE}
         uniform vec2 uSize; uniform float uSeed, uFront, uTilt, uCrease, uRelief; uniform vec3 uWet;
         uniform sampler2D uPaper, uBrickN;
         varying vec2 vP; varying vec2 vWall; varying vec3 vT; varying vec3 vB;
         ${EDGE}${WET}`,
      )
      .replace(
        '#include <map_fragment>',
        `float tear = uTorn > 0. ? tearAt(vP) : 1.;
         if (cut(vP, tear)) discard;
         vec3 ink = texture2D(map, vMapUv).rgb;
         vec3 print = ink;
         vec3 fibre = vec3(.72, .68, .6);
         if (uTorn > 0.) ink = mix(ink, fibre, smoothstep(uTorn + .045, uTorn + .014, tear + (vn(vP * 90.) - .5) * .02));
         if (!gl_FrontFacing) ink = fibre * .86;
         // Ein Knitterfoto je Bogen, gewendet statt gekachelt: keine Spiegelnaht.
         vec2 turn = vec2(fract(uSeed * .5) < .5 ? 1. : -1., fract(uSeed * .31) < .5 ? 1. : -1.);
         vec3 pn = texture2D(uPaper, vP * turn / (max(uSize.x, uSize.y) * 1.02) + .5).xyz;
         float glued = smoothstep(-.02, .14, max(0., uFront + uTilt * vP.x / uSize.x) - (uSize.y * .5 - vP.y));
         float wetK = gl_FrontFacing ? wetAt(uWet, vP, uSize) : 0.;
         float st = wetK > 0. ? streak(vP) : 0.;
         ink *= mix(1., .93 + .14 * pn.z, uCrease);
         ink *= .965 + .07 * vn(vP * 260.);
         ink *= 1. - wetK * .2;
         ink = mix(ink, vec3(.8, .8, .74), wetK * .1 * st);
         diffuseColor.rgb *= ink;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.86, .2 + .34 * st, wetK);')
      .replace(
        '#include <normal_fragment_maps>',
        `vec2 nxy = (pn.xy * 2. - 1.) * turn * uCrease * mix(.55, 1., glued);
         nxy += (texture2D(uBrickN, vWall / ${TILE.toFixed(2)}).xy * 2. - 1.) * uRelief * glued;
         float st2 = wetK > 0. ? streak(vP + vec2(0., .0035)) : 0.;
         nxy.y += (st - st2) * 1.1 * wetK;
         normal = normalize(normalize(vT) * nxy.x + normalize(vB) * nxy.y + normal * faceDirection * 1.) * 1.;
         normal *= faceDirection;`,
      );
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, sRGBTransferOETF(vec4(print, 1.)).rgb, uFlat);',
    );
  };
  mat.customProgramCacheKey = () => 'smallp-paper';

  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${NOISE}${DEFORM}\nvarying vec2 vP;`)
      .replace('#include <begin_vertex>', 'vP = position.xy; vec3 transformed = deform(position.xy);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform vec2 uSize; uniform float uSeed; varying vec2 vP;\n${EDGE}`)
      .replace('void main() {', 'void main() {\n if (cut(vP, uTorn > 0. ? tearAt(vP) : 1.)) discard;');
  };
  depth.customProgramCacheKey = () => 'smallp-paper-depth';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  // Kontaktschatten: Papierstärke, die eine Schattenkarte nicht auflöst.
  const m = 0.1;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + m * 2, h + m * 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uSize: u.uSize, uFront: u.uFront, uTilt: u.uTilt },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec2 uSize; uniform float uFront, uTilt; varying vec2 vP;
        void main(){ vec2 d = abs(vP - vec2(.012, -.014)) - uSize * .5;
          float o = length(max(d, 0.)); float a = exp(-o * 60.) * .6 + exp(-o * 18.) * .22;
          float f = uFront + uTilt * vP.x / uSize.x;
          a *= smoothstep(-.02, .1, f - (uSize.y * .5 - vP.y));
          gl_FragColor = vec4(0., 0., 0., a); }`,
    }),
  );
  shadow.position.z = 0.001;
  shadow.visible = !opt.torn;
  return { mesh, shadow, u, w, h };
}

export function makeWall(w: number, h: number, tex: WallTextures, tint: THREE.ColorRepresentation, wetSize?: THREE.Vector2, at = new THREE.Vector2(), matte = false) {
  const geo = new THREE.PlaneGeometry(w, h);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + at.x) / TILE, (pos.getY(i) + at.y) / TILE);
  const look = { map: tex.brick, normalMap: tex.brickN, color: tint, normalScale: new THREE.Vector2(1.7, 1.7) };
  const mat = matte ? new THREE.MeshLambertMaterial(look) : new THREE.MeshStandardMaterial({ ...look, roughnessMap: tex.brickArm });
  const wet = { value: new THREE.Vector3(0, 0, 0) };
  const size = { value: wetSize ?? new THREE.Vector2(1, 1) };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uArm = { value: tex.brickArm };
    sh.uniforms.uWet = wet;
    sh.uniforms.uWetSize = size;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}${WET}\nuniform sampler2D uArm; uniform vec3 uWet; uniform vec2 uWetSize; varying vec2 vW;`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float ao = texture2D(uArm, vMapUv).r;
         diffuseColor.rgb *= mix(.35, 1., ao) * (.66 + .62 * fbm(vW * .8 + 3.));
         float wetK = wetAt(uWet, vW, uWetSize);
         float st = wetK > 0. ? streak(vW) : 0.;
         diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .35 * wetK), vec3(.5, .49, .44), wetK * .16 * st);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .16 + .3 * st, wetK);');
  };
  mat.customProgramCacheKey = () => 'smallp-wall';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, wet };
}

/** Löst eine Ecke, aber nur, wenn kein Plakat darüber klebt. Sonst stäche sie durch. */
export function loosenCorner(sheet: Sheet3D, x: number, y: number, corner: number, len: number, covers: readonly { x: number; w: number; h: number }[]) {
  const cx = x + (corner % 2 ? 1 : -1) * (sheet.w / 2);
  const cy = y + (corner < 2 ? 1 : -1) * (sheet.h / 2);
  const m = len * 1.6 + 0.04;
  const hidden = covers.some((c) => Math.abs(cx - c.x) < c.w / 2 + m && Math.abs(cy) < c.h / 2 + m);
  if (!hidden) sheet.u.uCorner.value.setComponent(corner, len);
}

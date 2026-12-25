import * as THREE from 'three';

/** Eine Texturkachel Mauerwerk misst 1,5 m, sie hat 16 Lagen. */
export const TILE = 1.5;

/** Was ein Bogen braucht: das Relief darunter und zwei Knitterfotos. */
export interface SheetTextures {
  /** Normalen des Untergrunds, drückt sich durchs angeklebte Papier. */
  brickN: THREE.Texture;
  paperA: THREE.Texture;
  paperB: THREE.Texture;
}

export interface WallTextures extends SheetTextures {
  brick: THREE.Texture;
  brickArm: THREE.Texture;
}

export const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
`;

/** Abstand zur Risslinie, in Metern. Positiv ist der Teil, der oben hängen bleibt. */
const RIP_AT = /* glsl */ `
  // Der Riss läuft mit der Ablösekante mit: Wo der Bogen noch klebt, ist er heil.
  uniform vec3 uTear;
  float openAt(vec2 p){ return smoothstep(0., .05, dot(p, uTear.xy) - uTear.z); }
  #ifdef RISS
    // Fertige Risskante, dieselbe wie im HTML: rot die Kante, grün der helle Saum, in Metern.
    uniform sampler2D uRiss;
    vec2 rissAt(vec2 p){ return texture2D(uRiss, vec2(p.x / uSize.x + .5, .5)).xy; }
  #endif
  float ripAt(vec2 p){
    float x = p.x / uSize.x;
    #ifdef RISS
      return p.y - uSize.y * .5 + uRip.x + rissAt(p).x;
    #endif
    return p.y - uSize.y * .5 + uRip.x + uRip.y * x + uRip.z * (1. - 4. * x * x)
      + (fbm(vec2(p.x * 6. + uSeed, uSeed * 3.)) - .45) * .13 + (fbm(vec2(p.x * 42., uSeed)) - .45) * .022;
  }
`;
const RIP = `#ifdef PEEL\n uniform vec4 uRip;\n${RIP_AT}\n#endif\n`;

/**
 * Papier als dehnfreier Bogen: Was angedrückt ist, liegt an der Wand. Ab der
 * Klebefront löst es sich im Radius, hängt nach vorn und fällt durch sein
 * Gewicht wieder ins Lot. Ecken rollen sich um eine Diagonale.
 */
const DEFORM = /* glsl */ `
uniform vec2 uSize;
uniform float uFront, uTilt, uTime, uFlutter, uSeed, uFresh;
uniform vec4 uCorner;
#ifdef PINS
  // Punkte, an denen der Bogen festgehalten wird: xy Lage, z Halt, w Reichweite.
  uniform vec4 uPins[PINS];
  uniform float uBelly;
#endif
uniform float uLift;
#ifdef PEEL
  // Falz: xy Richtung, in die sich der Bogen löst, z Lage des Falzes von der Mitte aus, w Radius.
  uniform vec4 uPeel;
  // Klebt von hier aus nach beiden Seiten, z des Falzes ist dann der Abstand von diesem Punkt. Ab 90: nur eine Seite.
  uniform float uSplit;
  // So weit hebt sich der gelöste Teil zusätzlich, damit er über den Nachbarn liegt.
  uniform float uOver;
  // So weit legt sich das Papier um den Falz, danach steht es gerade ab. Große Werte ergeben eine Rolle.
  uniform float uTurn;
  // Riss quer durch den Bogen: x Abstand von oben, y Schräge, z Bauch, w welcher Teil bleibt (1 oben, -1 unten, 0 ganz).
  uniform vec4 uRip;
  ${RIP_AT}  vec3 peel(vec3 q, vec2 p){
    float t = dot(p, uPeel.xy);
    vec2 dir = uPeel.xy;
    if (uSplit < 90.) { dir *= t < uSplit ? -1. : 1.; t = abs(t - uSplit); }
    float v = t - uPeel.z;
    if (v <= 0.) return q;
    float R = uPeel.w, a = min(v / R, uTurn), r = R - .0011 * a, rest = v - R * a;
    q.xy += dir * (r * sin(a) + rest * cos(a) - v);
    q.z += R - r * cos(a) + rest * sin(a) + uOver * smoothstep(0., .05, v);
    q.z += smoothstep(0., .4, rest) * sin(rest * 9. - uTime * 7. + uSeed) * .012 * uFlutter;
    return q;
  }
#endif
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
  #ifdef PINS
    // Am Halt liegt das Papier an, dazwischen bläht es sich eine Spur.
    float open = 1.;
    for (int i = 0; i < PINS; i++) {
      vec2 d = (p - uPins[i].xy) / uPins[i].w;
      open *= 1. - uPins[i].z * exp(-dot(d, d));
    }
    q = mix(vec3(p, .003), q, open);
    // Frei schwebt es vor der Wand, leicht gewölbt wie ein Bogen zwischen zwei Händen.
    vec2 c = p / uSize;
    q.z += uLift * open * (.86 + .5 * c.x * c.x - .22 * c.y + .1 * sin(uTime * 1.15 + uSeed + c.y * 2.4 + c.x * 1.2));
    q.z += uBelly * open * ((.5 + .5 * sin(p.x * 3.1 + p.y * 2. + uTime * 1.3 + uSeed)) * .05 + (.5 + .5 * sin(p.x * 7. - uTime * 2.1 + p.y * 5.)) * .012);
  #endif
  #ifdef PEEL
    // Am Riss steht der Rest, der hängen bleibt, eine Spur ab. Am Seitenrand
    // liegt er an, sonst stäche er durch die Bahn daneben.
    if (uRip.w > .5) q.z += .016 * openAt(p) * smoothstep(.03, .12, uSize.x * .5 - abs(p.x)) * exp(-max(ripAt(p), 0.) * 26.) * (.35 + vn(vec2(p.x * 9., uSeed)));
    q = peel(q, p);
  #endif
  float wind = (sin(uTime * 2.1 + uSeed) * .5 + sin(uTime * 5.3 + uSeed * 2.)* .22) * .22;
  q = curl(q, p, vec2(-1., 1.), uCorner.x, wind);
  q = curl(q, p, vec2(1., 1.), uCorner.y, wind);
  q = curl(q, p, vec2(-1., -1.), uCorner.z, wind);
  q = curl(q, p, vec2(1., -1.), uCorner.w, wind);
  return q;
}
`;

/** Altplakate sind großflächig gerissen. */
const TORN = /* glsl */ `
uniform float uTorn, uFlat;
float tearAt(vec2 p){
  vec2 q = min(p + uSize * .5, uSize * .5 - p);
  float e = min(q.x, q.y) / min(uSize.x, uSize.y);
  return fbm(p * 2.3 + uSeed * 3.1) * .66 + fbm(p * 12. + uSeed) * .26 + smoothstep(0., .3, e) * .22;
}
`;

/**
 * Geklebtes Papier hat keine Linealkante: Läuft eine Falte bis an den Rand,
 * fehlt sie dort und der Rand springt ein. Gelesen wird dieselbe Stelle im
 * selben Knitterfoto wie auf der Fläche, dazu ein sanfter Schwung von Hand.
 */
const RAND = /* glsl */ `
uniform vec4 uGrain; uniform sampler2D uPaper;
vec2 grainTurn(){ return vec2(fract(uSeed * .5) < .5 ? 1. : -1., fract(uSeed * .31) < .5 ? 1. : -1.); }
vec2 grainAt(vec2 p){
  return mat2(cos(uGrain.z), sin(uGrain.z), -sin(uGrain.z), cos(uGrain.z)) * p * grainTurn() / (max(uSize.x, uSize.y) * 1.02 * uGrain.w) + .5 + uGrain.xy;
}
float pulled(vec2 p, float t, float side){
  vec3 k = textureLod(uPaper, grainAt(p), 3.8).xyz * 2. - 1.;
  vec3 far = textureLod(uPaper, grainAt(p), 5.).xyz * 2. - 1.;
  // Kleine Zettel knittern feiner, darum springt ihr Rand auch weniger ein.
  float size = clamp(min(uSize.x, uSize.y) * 1.6, .45, 1.);
  float fold = smoothstep(.04, .4, length(k)) * .006 + smoothstep(.02, .24, length(far)) * .004;
  return .0008 + size * (fold + .006 * vn(vec2(t * 2.1 + uSeed, side)) + .002 * vn(vec2(t * 7., side + uSeed)));
}
// Abstand zur echten Kante in Metern, außen negativ.
float edgeAt(vec2 p){
  const float M = .02;
  vec2 a = uSize * .5 - abs(p), s = sign(p);
  float d = M;
  if (uFlat > .99) return d;
  if (a.x < M) d = min(d, a.x - pulled(vec2(s.x * (uSize.x * .5 - .004), p.y), p.y, s.x + 3.) * (1. - uFlat));
  if (a.y < M) d = min(d, a.y - pulled(vec2(p.x, s.y * (uSize.y * .5 - .004)), p.x, s.y + 7.) * (1. - uFlat));
  return d;
}
`;

/** Nasser Kleister: xy = Front und Neigung, z = Menge. Trocknet, wenn z sinkt. */
const WET = /* glsl */ `
float wetAt(vec3 wet, vec2 p, vec2 size){
  if (wet.z <= 0.) return 0.;
  float s = size.y * .5 - p.y;
  #ifdef PEEL
    // Hinter dem Quast ist es gleich wieder trocken. Sonst kippt am Ende die ganze Farbe.
    wet.z *= smoothstep(.42, .1, wet.x - s);
    if (wet.z <= 0.) return 0.;
  #endif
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
  /** Nur mit `pins`. */
  uPins: THREE.IUniform<THREE.Vector4[]>;
  uBelly: THREE.IUniform<number>;
  /** So weit schwebt der Bogen vor der Wand, wo ihn nichts hält, in Metern. */
  uLift: THREE.IUniform<number>;
  /** Abstand des ganzen Bogens zur Wand, in Metern: Der Kontaktschatten verschwindet dann. */
  uAway: THREE.IUniform<number>;
  /** Nur mit `peel`. */
  uPeel: THREE.IUniform<THREE.Vector4>;
  uSplit: THREE.IUniform<number>;
  uTurn: THREE.IUniform<number>;
  uRip: THREE.IUniform<THREE.Vector4>;
  /** Bis wohin der Riss offen ist: xy Richtung, z Lage der Kante. Weit im Minus heißt ganz offen. */
  uTear: THREE.IUniform<THREE.Vector3>;
  uOver: THREE.IUniform<number>;
  /** Welcher Ausschnitt des Knitterfotos: Versatz xy, Drehung, Maßstab. */
  uGrain: THREE.IUniform<THREE.Vector4>;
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
  tex: SheetTextures,
  opt: { /** Lässt sich aufrollen, abziehen und zerreißen. */ peel?: boolean; /** Feste Risskante statt einer gerechneten, nur mit `peel`. */ riss?: THREE.Texture; /** Kann ein- und ausblenden. */ fade?: boolean; /** Ausschnitt des Knitterfotos, sonst liegt es mittig. */ grain?: THREE.Vector4; /** Versatz der Kachel in Metern. */ tileAt?: THREE.Vector2; /** So viele Punkte halten den Bogen, statt dass er klebt. */ pins?: number; /** Stärke des Kontaktschattens, 1 = wie im Tunnel, 0 = keiner. */ contact?: number; /** Größe einer Kachel des Untergrunds in Metern. */ tile?: THREE.Vector2; seed: number; paper?: 'a' | 'b'; torn?: number; segments?: number; time: THREE.IUniform<number>; crease?: number; relief?: number; /** -1, wenn die Wand gegenüber hängt */ side?: 1 | -1; /** Ohne Glanz: spart bei vielen Lampen den größten Teil der Rechnung. */ matte?: boolean },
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
    uPins: { value: Array.from({ length: opt.pins ?? 0 }, () => new THREE.Vector4(0, 0, 0, 1)) },
    uBelly: { value: 0 },
    uLift: { value: 0 },
    uAway: { value: 0 },
    uPeel: { value: new THREE.Vector4(0, -1, 99, 0.06) },
    uSplit: { value: 99 },
    uTurn: { value: 2.4 },
    uRip: { value: new THREE.Vector4(0, 0, 0, 0) },
    uTear: { value: new THREE.Vector3(0, -1, -99) },
    uOver: { value: 0 },
    uGrain: { value: opt.grain ?? new THREE.Vector4(0, 0, 0, 1) },
  };
  const defines: Record<string, number> = {};
  if (opt.pins) defines.PINS = opt.pins;
  if (opt.peel) defines.PEEL = 1;
  if (opt.riss) {
    defines.RISS = 1;
    u.uRiss = { value: opt.riss };
  }
  const extra = {
    uPaper: { value: opt.paper === 'b' ? tex.paperB : tex.paperA },
    uBrickN: { value: tex.brickN },
    uCrease: { value: opt.crease ?? 0.5 },
    uRelief: { value: opt.relief ?? 0.5 },
    uSide: { value: opt.side ?? 1 },
    uTile: { value: opt.tile ?? new THREE.Vector2(TILE, TILE) },
    uTileAt: { value: opt.tileAt ?? new THREE.Vector2() },
  };
  const seg = opt.segments ?? 110;
  const geo = new THREE.PlaneGeometry(w, h, Math.max(2, Math.round((seg * w) / Math.max(w, h))), Math.max(2, Math.round((seg * h) / Math.max(w, h))));
  const mat = opt.matte ? new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide, transparent: !!opt.fade, forceSinglePass: true });
  mat.defines = { ...mat.defines, ...defines };
  // Glättet die unregelmäßige Kante auch dort, wo das Papier nicht durchscheinen darf.
  mat.alphaToCoverage = !opt.fade;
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
         uniform vec2 uSize; uniform float uSeed, uFront, uTilt, uCrease, uRelief; uniform vec2 uTile, uTileAt; uniform vec3 uWet;
         uniform sampler2D uBrickN;
         varying vec2 vP; varying vec2 vWall; varying vec3 vT; varying vec3 vB;
         ${RIP}${TORN}${RAND}${WET}`,
      )
      .replace(
        '#include <map_fragment>',
        `float tear = uTorn > 0. ? tearAt(vP) : 1.;
         if (tear < uTorn) discard;
         float rim = clamp(edgeAt(vP) / (length(fwidth(vP)) * .8) + .5, 0., 1.);
         if (rim <= 0.) discard;
         diffuseColor.a *= rim;
         vec3 ink = texture2D(map, vMapUv).rgb;
         vec3 print = ink;
         vec3 fibre = vec3(.72, .68, .6);
         #ifdef PEEL
           if (uRip.w != 0.) {
             float rd = ripAt(vP) * uRip.w;
             if (rd < 0.) discard;
             // Beim Reißen bleibt der Papierkern stehen: heller, faseriger Saum, mal schmal, mal breit.
             float hem = uRip.w > 0. ? .004 + .05 * vn(vec2(vP.x * 11., uSeed * 2.)) * vn(vec2(vP.x * 31. + 5., uSeed)) : .004;
             #ifdef RISS
               hem = rissAt(vP).y;
             #endif
             hem *= .7 + .6 * vn(vP * 120.);
             ink = mix(ink, vec3(.9, .88, .82) * (.9 + .14 * vn(vP * 210.)), smoothstep(hem, hem * .72, rd) * openAt(vP));
           }
         #endif
         if (uTorn > 0.) ink = mix(ink, fibre, smoothstep(uTorn + .045, uTorn + .014, tear + (vn(vP * 90.) - .5) * .02));
         if (!gl_FrontFacing) {
           ink = fibre * .86;
           #ifdef PEEL
             // Unbedruckte Rückseite: helles Papier, der Druck scheint nur als Hauch durch.
             ink = vec3(.93, .9, .82) * mix(vec3(1.), print, .1);
           #endif
         }
         // Ein Knitterfoto je Bogen, gewendet statt gekachelt: keine Spiegelnaht.
         vec2 turn = grainTurn();
         vec3 pn = texture2D(uPaper, grainAt(vP)).xyz;
         float glued = smoothstep(-.02, .14, max(0., uFront + uTilt * vP.x / uSize.x) - (uSize.y * .5 - vP.y));
         float wetK = gl_FrontFacing ? wetAt(uWet, vP, uSize) : 0.;
         float st = wetK > 0. ? streak(vP) : 0.;
         ink *= mix(1., .93 + .14 * pn.z, uCrease);
         ink *= .965 + .07 * vn(vP * 260.);
         ink *= 1. - wetK * .2;
         ink = mix(ink, vec3(.8, .8, .74), wetK * .1 * st);
         diffuseColor.rgb *= ink;`,
      )
      // Licht fällt durch dünnes Papier: Die Rückseite ist auch im Schatten nie grau.
      .replace('#include <emissivemap_fragment>', '#ifdef PEEL\n if (!gl_FrontFacing) totalEmissiveRadiance += ink * vec3(.36, .33, .28);\n#endif')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.86, .2 + .34 * st, wetK);')
      .replace(
        '#include <normal_fragment_maps>',
        `vec2 nxy = (pn.xy * 2. - 1.) * turn * uCrease * mix(.55, 1., glued);
         nxy += (texture2D(uBrickN, (vWall + uTileAt) / uTile).xy * 2. - 1.) * uRelief * glued;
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
  depth.defines = { ...defines };
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${NOISE}${DEFORM}\nvarying vec2 vP;`)
      .replace('#include <begin_vertex>', 'vP = position.xy; vec3 transformed = deform(position.xy);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform vec2 uSize; uniform float uSeed; varying vec2 vP;\n${RIP}${TORN}`)
      .replace('void main() {', 'void main() {\n if (uTorn > 0. && tearAt(vP) < uTorn) discard;\n#ifdef PEEL\n if (uRip.w != 0. && ripAt(vP) * uRip.w < 0.) discard;\n#endif');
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
      uniforms: { uSize: u.uSize, uFront: u.uFront, uTilt: u.uTilt, uAway: u.uAway, uPeel: u.uPeel, uSplit: u.uSplit, uContact: { value: opt.contact ?? 1 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec2 uSize; uniform vec4 uPeel; uniform float uFront, uTilt, uContact, uAway, uSplit; varying vec2 vP;
        void main(){ vec2 d = abs(vP - vec2(.007, -.009)) - uSize * .5;
          float o = length(max(d, 0.)); float a = (exp(-o * 95.) * .2 + exp(-o * 30.) * .09) * uContact * exp(-uAway * 55.);
          float f = uFront + uTilt * vP.x / uSize.x;
          a *= smoothstep(-.02, .1, f - (uSize.y * .5 - vP.y)) * smoothstep(.095, .02, o);
          // Nur wo das Papier klebt, liegt es auf. Der Schatten wächst mit der Klebefront mit.
          float t = dot(vP, uPeel.xy);
          a *= 1. - smoothstep(-.05, .03, (uSplit < 90. ? abs(t - uSplit) : t) - uPeel.z);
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

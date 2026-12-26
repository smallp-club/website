import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { loosenCorner, makeSheet, makeWall } from './materials';
import { drawClaim } from './poster-canvas';
import { FIRST_READ, LIGHT_OFF, LIGHT_ON, TOTAL, locate } from './plan';
import { PX, lerp, smooth, span, type SceneFactory } from './stage';

/** Lichtfleck: weich als Hof um die Lampe, mit Rand als unscharfe Laterne in der Ferne. */
function disc(bokeh: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 62);
    if (bokeh) {
      r.addColorStop(0, 'rgba(255,255,255,.5)');
      r.addColorStop(0.82, 'rgba(255,255,255,.62)');
      r.addColorStop(0.92, 'rgba(255,255,255,.9)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
    } else {
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.12, 'rgba(255,255,255,.42)');
      r.addColorStop(0.4, 'rgba(255,255,255,.1)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
    }
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

/** Straße dahinter: Dunst am Horizont, Häuserzeile mit einzelnen Fenstern, Laternen als Unschärfe. */
function addStreet(scene: THREE.Scene, mid: number, length: number, ground: number, axis: number) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(45, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vD; void main(){ float h = max(vD.y, 0.);
        vec3 c = mix(vec3(.0125, .0105, .0105), vec3(.0022, .0034, .0055), smoothstep(0., .42, h));
        c += vec3(.022, .011, .005) * exp(-h * 11.);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.position.x = mid;
  sky.renderOrder = -10;
  scene.add(sky);

  const rnd = (i: number) => (((Math.sin(i * 127.1 + 3.3) * 43758.5453) % 1) + 1) % 1;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 512;
  const g = c.getContext('2d');
  if (g) {
    g.filter = 'blur(9px)';
    let x = -20;
    for (let i = 0; x < 2060; i++) {
      const bw = 130 + rnd(i) * 170;
      const bh = 190 + rnd(i + 40) * 250;
      const v = 15 + rnd(i + 80) * 8;
      g.fillStyle = `rgba(${v + 4},${v + 2},${v},.88)`;
      g.fillRect(x, 512 - bh, bw + 2, bh);
      for (let wy = 512 - bh + 26; wy < 460; wy += 46)
        for (let wx = x + 18; wx < x + bw - 26; wx += 36) {
          const k = rnd(wx * 1.7 + wy * 3.1);
          if (k < 0.84) continue;
          g.fillStyle = k > 0.95 ? 'rgba(150,185,205,.55)' : `rgba(255,${176 + k * 40},110,${0.35 + (k - 0.8) * 2.4})`;
          g.fillRect(wx, wy, 15, 24);
        }
      x += bw;
    }
  }
  const houses = new THREE.CanvasTexture(c);
  houses.colorSpace = THREE.SRGBColorSpace;
  const row = (px: number, pz: number, ry: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: houses, transparent: true, fog: false, side: THREE.DoubleSide }));
    m.position.set(px, ground + h / 2 - 0.05, pz);
    m.rotation.y = ry;
    m.renderOrder = -9;
    scene.add(m);
  };
  row(mid + length / 2 + 17, axis, -Math.PI / 2, 34, 8.5);
  row(mid - length / 2 - 17, axis, Math.PI / 2, 34, 8.5);

  const flare = disc(true);
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1;
    const far = rnd(i + 200);
    const warm = rnd(i + 300);
    const color = warm > 0.86 ? 0xd8412a : warm > 0.7 ? 0x9cc7e6 : warm > 0.62 ? 0x7bdcb5 : 0xffb469;
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flare, color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.18 + rnd(i + 500) * 0.4 }));
    m.position.set(mid + side * (length / 2 + 5 + far * 10), ground + 0.5 + rnd(i + 100) ** 1.6 * 3.1, axis + (rnd(i + 400) - 0.5) * 9);
    m.scale.setScalar(0.28 + rnd(i + 600) * 0.6);
    scene.add(m);
  }
}

const WetGround = {
  name: 'WetGround',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tNormal: { value: null } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUvR; varying vec3 vWp;
    void main(){ vUvR = textureMatrix * vec4(position, 1.); vWp = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse, tNormal; varying vec4 vUvR; varying vec3 vWp;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    void main(){
      vec2 g = vWp.xz;
      float puddle = smoothstep(.4, .7, n(g * vec2(.9, 1.7)) * .65 + n(g * 3.1) * .35);
      puddle = mix(puddle, .55, smoothstep(5., 14., distance(cameraPosition, vWp)));
      vec3 nn = texture2D(tNormal, g * .8).xyz * 2. - 1.;
      vec2 uv = vUvR.xy / vUvR.w;
      float amp = mix(.085, .008, puddle);
      vec3 c = vec3(0.);
      for (int i = 0; i < 7; i++) { float k = float(i) / 6. - .5; c += texture2D(tDiffuse, uv + nn.xy * amp + vec2(k * .006, k * mix(.09, .014, puddle))).rgb; }
      c /= 7.;
      vec3 V = normalize(cameraPosition - vWp);
      float fr = .1 + .9 * pow(1. - clamp(V.y, 0., 1.), 3.);
      gl_FragColor = vec4(c * fr * mix(.3, 1., puddle), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/** Feuchtraumleuchte unter der Decke: Blechwanne, Leuchtstoffröhre, Hof. */
function makeTube(tin: THREE.Material) {
  const g = new THREE.Group();
  const pan = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.13), tin);
  const glass = new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.4, emissive: 0xffe9c8, emissiveIntensity: 0 });
  const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 1.14, 6, 16), glass);
  tube.rotation.z = Math.PI / 2;
  tube.position.y = -0.045;
  const glow = new THREE.SpriteMaterial({ map: disc(false), color: 0xffdcae, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 });
  const halo = new THREE.Sprite(glow);
  halo.position.y = -0.06;
  halo.scale.set(2.1, 0.85, 1);
  g.add(pan, tube, halo);
  return { g, glass, glow };
}

/**
 * C, die Unterführung: Plakate hängen abwechselnd links und rechts. Beim Wechsel
 * dreht sich die Kamera durch den Tunnel zur Wand gegenüber. Anfang und Ende
 * sind eine flache Seite.
 */
const walk: SceneFactory = (s) => {
  const { scene, camera, layout, tex, time } = s;
  const w = layout.w / PX;
  const h = layout.h / PX;
  const camY = layout.shift / PX;
  const small = w < 1.6;
  const n = s.posters.length;
  // Ein Blickwinkel für den ganzen Weg, wie bei einem Auge. Zoomt die Kamera beim
  // Umdrehen mit, dehnt sich der Raum, und das sieht falsch aus.
  const fov = small ? 64 : 50;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  // Leseabstand: Ein Pixel des Plakats ist ein Pixel der Seite. Der Bogen liegt 15 mm vor der Wand.
  const d = layout.vh / PX / 2 / Math.tan((fov * Math.PI) / 360) + 0.015;
  const T = d + (small ? 1.15 : 2); // Breite des Tunnels: Platz zum Lesen plus Schulter
  const axis = T / 2;
  const gap = small ? w * 0.62 + 1.7 : w * 0.6 + 2;
  const xs = s.posters.map((_, i) => i * gap);
  const mid = xs[n - 1]! / 2;
  const L = xs[n - 1]! + w + (small ? 8 : 9);
  const ground = -h / 2 - 0.5;
  const top = h / 2 + 0.85;
  const H = top - ground;

  scene.background = new THREE.Color(0x0b0b0d);
  scene.fog = new THREE.Fog(0x120f0e, 7, 26);
  addStreet(scene, mid, L, ground, axis);

  // Zwei Wände. In der zweiten zeigt x nach links, darum die Vorzeichen.
  const walls = [new THREE.Group(), new THREE.Group()] as const;
  walls[1].rotation.y = Math.PI;
  walls[1].position.z = T;
  scene.add(...walls);
  walls.forEach((g, k) => {
    const cx = k ? -mid : mid;
    const at = new THREE.Vector2(cx, (top + ground) / 2);
    const wall = makeWall(L, H, tex, k ? 0xada199 : 0xb7a39b, undefined, at, true);
    wall.mesh.position.set(at.x, at.y, 0);
    g.add(wall.mesh);
  });

  const tin = new THREE.MeshStandardMaterial({ color: 0x4d5150, metalness: 0.5, roughness: 0.5 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0xa8a39a, roughness: 0.92 });
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x74767a, roughness: 0.75 });
  const plane = (pw: number, ph: number) => {
    const geo = new THREE.PlaneGeometry(pw, ph);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * pw * 0.6, uv.getY(i) * ph * 0.6);
    return geo;
  };

  const ceiling = new THREE.Mesh(plane(L, T), concrete);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(mid, top, axis);
  scene.add(ceiling);
  const beams = Math.floor(L / 1.75);
  for (let i = 0; i <= beams; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, T), concrete);
    beam.position.set(mid - L / 2 + (i * L) / beams, top - 0.08, axis);
    scene.add(beam);
  }
  // Rohre unter der Decke, Rinne am Boden
  [[0.12, 0.045, 0.2], [0.23, 0.028, 0.23], [T - 0.13, 0.036, 0.21]].forEach(([z, r, y]) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 20), tin);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(mid, top - y!, z!);
    scene.add(pipe);
  });
  [0.09, T - 0.09].forEach((z) => {
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(L, 0.09, 0.18), concrete);
    kerb.position.set(mid, ground + 0.045, z);
    kerb.receiveShadow = true;
    scene.add(kerb);
  });

  const floor = new THREE.Mesh(plane(L + 34, 16), asphalt);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(mid, ground, axis);
  floor.receiveShadow = true;
  scene.add(floor);
  void s.loadTexture('/3d/plakatwand/ground-color.webp', true).then((t) => {
    [asphalt, concrete].forEach((m) => {
      m.map = t;
      m.needsUpdate = true;
    });
  });
  const res = small ? 0.5 : 0.75;
  const mirror = new Reflector(new THREE.PlaneGeometry(L + 34, 16), {
    textureWidth: Math.round(layout.vw * res),
    textureHeight: Math.round(layout.vh * res),
    shader: WetGround,
    multisample: 0,
  });
  const mm = mirror.material as THREE.ShaderMaterial;
  mm.transparent = true;
  mm.blending = THREE.AdditiveBlending;
  mm.depthWrite = false;
  mm.toneMapped = false;
  mirror.visible = false;
  // Die Spiegelung zeichnet die Szene ein zweites Mal, also nur, wenn Boden im Bild ist.
  let wetReady = false;
  const floorInRead = camY - layout.vh / PX / 2 < ground;
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(mid, ground + 0.004, axis);
  scene.add(mirror);
  void s.loadTexture('/3d/plakatwand/ground-normal.webp').then((t) => {
    [asphalt, concrete].forEach((m) => {
      m.normalMap = t;
      m.needsUpdate = true;
    });
    const slot = mm.uniforms.tNormal;
    if (slot) slot.value = t;
    wetReady = true;
  });

  // Reste alter Plakate auf beiden Seiten
  const covers = [0, 1].map((k) => xs.flatMap((x, i) => (i % 2 === k ? [{ x: k ? -x : x, w, h }] : [])));
  for (let i = 0; i < (small ? 18 : 30); i++) {
    const map = s.scraps[(i * 5) % s.scraps.length];
    if (!map) continue;
    const r = (k: number) => (((Math.sin(i * 91.7 + k * 13.1) * 43758.5) % 1) + 1) % 1;
    const k = i % 2;
    const sw = 0.45 + r(1) * 0.55;
    const old = makeSheet(map, sw, sw * (1 + r(2) * 0.5), tex, { seed: 2 + i * 3.7, torn: 0.42 + r(3) * 0.13, segments: 14, time, crease: 0.9, side: k ? -1 : 1, matte: true });
    const g = new THREE.Group();
    const x = mid + (((i + 0.5) / (small ? 18 : 30)) - 0.5) * (L - 2) + (r(4) - 0.5) * 0.8;
    g.position.set(k ? -x : x, lerp(-h * 0.45, h * 0.5, r(5)), 0.0003 * i);
    g.rotation.z = (r(6) - 0.5) * 0.14;
    for (let c = 0; c < 4; c++) if (r(7 + c) > 0.4) loosenCorner(old, g.position.x, g.position.y, c, 0.07 + r(7 + c) * 0.08, covers[k]!);
    g.add(old.mesh);
    walls[k]!.add(g);
  }

  const tilts = [-0.008, 0.009, -0.006, 0.007];
  const lamps = s.posters.map((map, i) => {
    const x = xs[i]!;
    const k = i % 2;
    const sheet = makeSheet(map, w, h, tex, { seed: 4.1 + i * 6.3, paper: k ? 'b' : 'a', segments: small ? 48 : 72, time, crease: 0.4, relief: 0.34, side: k ? -1 : 1, matte: true });
    const g = new THREE.Group();
    g.position.set(k ? -x : x, 0, 0.012);
    g.add(sheet.shadow, sheet.mesh);
    walls[k]!.add(g);
    const lamp = makeTube(tin);
    lamp.g.position.set(x, top - 0.2, axis);
    scene.add(lamp.g);
    const wz = k ? T : 0;
    const light = new THREE.SpotLight(0xffecd4, 0, 0, 0.7, 1, 0);
    light.position.set(x - w * 0.2, top - 0.05, lerp(wz, axis, 0.92));
    light.target.position.set(x, -h * 0.1, wz);
    light.angle = Math.min(1.15, Math.atan((Math.max(w, h) * 0.7) / light.position.distanceTo(light.target.position)) + 0.24);
    light.castShadow = true;
    light.shadow.mapSize.setScalar(1024);
    light.shadow.camera.near = 0.4;
    light.shadow.camera.far = 7;
    light.shadow.bias = -0.002;
    light.shadow.normalBias = 0.014;
    light.shadow.radius = 5;
    scene.add(light, light.target);
    return { sheet, lamp, light };
  });
  // Stirnwand im Rücken: der Claim, für alle, die sich umdrehen
  const end = new THREE.Group();
  end.position.set(mid - L / 2 + 0.02, 0, axis);
  end.rotation.y = Math.PI / 2;
  const endWall = makeWall(T, H, tex, 0xb7a39b, undefined, undefined, true);
  endWall.mesh.position.y = (top + ground) / 2;
  const cw = small ? 1.55 : T * 0.84;
  const ch = small ? 1.75 : Math.min(H * 0.66, cw * 0.62);
  const claimMap = new THREE.CanvasTexture(drawClaim(cw / ch, s.font));
  claimMap.colorSpace = THREE.SRGBColorSpace;
  claimMap.anisotropy = 8;
  const claim = makeSheet(claimMap, cw, ch, tex, { seed: 31.3, segments: 60, time, crease: 0.5, relief: 0, matte: true });
  claim.u.uCorner.value.set(0, 0.2, 0, 0.16);
  const claimAt = new THREE.Group();
  claimAt.position.set(0, (top + ground) / 2 + 0.06, 0.006);
  claimAt.rotation.z = 0.008;
  claimAt.add(claim.shadow, claim.mesh);
  end.add(endWall.mesh, claimAt);
  scene.add(end);
  const endLight = new THREE.SpotLight(0xffecd4, 3.4, 0, 0.95, 1, 0);
  endLight.position.set(mid - L / 2 + 1.9, top - 0.1, axis - 0.5);
  endLight.target.position.set(mid - L / 2, (top + ground) / 2 - 0.1, axis);
  scene.add(endLight, endLight.target);

  // Streulicht im Gang, am Ausgang ein kühler Schein in Markenfarbe
  const spill = [xs[0]! + gap * 0.5, xs[2]! + gap * 0.5].map((x) => {
    const p = new THREE.PointLight(0xffe2ba, 0, 9, 1.4);
    p.position.set(x, top - 0.5, axis);
    scene.add(p);
    return p;
  });
  const exit = new THREE.PointLight(0x7bdcb5, 7, 8, 1.5);
  exit.position.set(mid + L / 2 - 0.6, top - 0.6, axis);
  scene.add(exit);
  const exitTube = makeTube(tin);
  exitTube.glass.emissive.set(0x7bdcb5);
  exitTube.glass.emissiveIntensity = 4;
  exitTube.glow.color.set(0x7bdcb5);
  exitTube.glow.opacity = 0.5;
  exitTube.g.position.set(mid + L / 2 - 0.9, top - 0.2, axis);
  scene.add(exitTube.g);
  scene.add(new THREE.HemisphereLight(0x8fa3bb, 0x2a221c, 0.34));
  scene.environmentIntensity = 0.26;

  // Zwei Folien über dem ganzen Bild, beide rechnen nur Helligkeit. `veil` liegt hinter dem
  // gelesenen Plakat: Wo sie die Wand wegnimmt, ist die Leinwand durchsichtig, und man sieht das
  // Papier der Seite. `dim` liegt davor und dunkelt auch das Plakat ab.
  const folie = (order: number, alpha: { src: THREE.BlendingSrcFactor; dst: THREE.BlendingDstFactor }) => {
    const wert = { value: new THREE.Vector2(1, 0) };
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcColorFactor,
        blendSrcAlpha: alpha.src,
        blendDstAlpha: alpha.dst,
        uniforms: { uWert: wert },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: 'uniform vec2 uWert; void main(){ gl_FragColor = vec4(vec3(uWert.x), uWert.y); }',
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = order;
    m.layers.enable(1);
    scene.add(m);
    return { m, wert: wert.value };
  };
  const veil = folie(10, { src: THREE.OneFactor, dst: THREE.ZeroFactor });
  const dim = folie(30, { src: THREE.ZeroFactor, dst: THREE.OneFactor });
  // Über dem Vorhang muss das Plakat durchsichtig einsortiert sein, sonst nicht:
  // Als deckende Fläche verdeckt es die Wand dahinter und spart deren Berechnung.
  const covers3d = lamps.map(({ sheet: { mesh } }, i) => {
    const solid = mesh.material as THREE.MeshLambertMaterial;
    const over = solid.clone();
    over.transparent = true;
    over.onBeforeCompile = solid.onBeforeCompile;
    over.customProgramCacheKey = solid.customProgramCacheKey;
    mesh.layers.enable(1);
    return { i, mesh, solid, over };
  });
  // Ebene 1: alles, was die flache Seite braucht. Lichter bleiben auf beiden, damit
  // beim Umschalten kein Shader neu gebaut wird.
  scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(1); });
  lamps.forEach((l) => { l.light.shadow.autoUpdate = false; });
  let lead = -1;

  // Flach auf der Seite sieht der Bogen aus wie sein HTML: fast nur Druck, ein Rest Papier.
  const DRUCK = 0.7;

  // Beim Lesen steht niemand ganz still: ein paar Zentimeter am Plakat entlang.
  const sway = small ? 0.025 : 0.05;
  const smoother = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
  const wallZ = (i: number) => (i % 2 ? T : 0);
  const standZ = (i: number) => (i % 2 ? T - d : d);
  /** Blickrichtung von einem Standpunkt auf die Mitte von Plakat i. */
  const facing = (i: number, x: number, z: number) => (i % 2 ? -Math.PI : 0) + (i % 2 ? 1 : -1) * Math.atan2(xs[i]! - x, Math.abs(wallZ(i) - z));

  /** Vor dem Plakat. Am Anfang und am Ende genau in der Mitte, damit es sich mit der flachen Seite deckt. */
  const stand = (i: number, read: number) => {
    const off = i === 0 ? smooth(span(read, 0.45, 1)) : i === n - 1 ? smooth(span(read, 0, 0.5)) - 1 : read * 2 - 1;
    const x = xs[i]! + off * sway;
    return { x, z: standZ(i), yaw: facing(i, x, standZ(i)) };
  };
  /**
   * Der Weg zum nächsten Plakat in einem Zug: Erst geht der Blick weg vom Plakat
   * in den Gang, dann folgt der Körper. Unterwegs findet das Auge das nächste
   * Plakat und hält es fest, bis man davorsteht.
   */
  const walkTo = (i: number, q: number) => {
    const from = stand(i, 1);
    const to = stand(i + 1, 0);
    const go = smoother(span(q, 0.05, 1));
    const x = lerp(from.x, to.x, go);
    const z = lerp(from.z, to.z, go);
    const found = smooth(span(q, 0.3, 0.86));
    const ahead = lerp(-Math.PI / 2, facing(i + 1, x, z), found);
    return { x, z, yaw: lerp(facing(i, from.x, from.z), ahead, smoother(span(q, 0, 0.46))) };
  };

  camera.rotation.order = 'YXZ';
  let flat = 1;
  let before = 0;
  // Das Licht geht gerade an einem Plakat an, das bis eben flach auf der Seite hing.
  let waking = 0;
  let front = 0;
  return {
    update(progress, now, pointer, look, hold) {
      const t = progress * TOTAL;
      const at = locate(progress);
      const i = hold ?? at.i;
      const q = hold === undefined ? at.walk : 0;
      const pose = hold !== undefined ? { x: xs[i]!, z: standZ(i), yaw: i % 2 ? -Math.PI : 0 } : q > 0 ? walkTo(i, q) : stand(i, at.read);
      const motion = Math.min(1, 4 * q * (1 - q) * 1.15);

      // Der Lichtschalter läuft in Zeit, nicht am Scrollrad: Er überrascht.
      const dt = Math.min(0.1, Math.max(0, now - before));
      before = now;
      const wantFlat = hold !== undefined || t < LIGHT_ON || t > LIGHT_OFF ? 1 : 0;
      if (hold !== undefined) {
        flat = 1;
        front = hold;
        waking = 1;
      } else if (flat === 0) waking = 0;
      if (!waking) front = t < TOTAL / 2 ? 0 : n - 1;
      const far = !waking && t > FIRST_READ && t < LIGHT_OFF - 0.45;
      flat = far ? 0 : flat + (wantFlat - flat) * (1 - Math.exp(-dt * (!wantFlat ? 9 : flat < 0.5 ? 6 : 11)));
      if (Math.abs(flat - wantFlat) < 0.004) flat = wantFlat;
      // Flach wirft die Ecke keinen Schatten mehr. Das muss einmal neu gerechnet werden.
      if (flat === 1 && lead !== -1) {
        lamps[front]!.light.shadow.needsUpdate = true;
        lead = -1;
      }
      // Erst geht auf der Seite das Licht aus, dann springen die Röhren an. Nie beides zugleich:
      // Halb Papier und halb Tunnel sieht aus wie Nebel. Zurück läuft es genauso.
      const dunkel = Math.min(1, 2 * (1 - flat));
      const hell = Math.max(0, 1 - 2 * flat);
      veil.wert.set(hell, dunkel);
      dim.wert.x = 1 - 0.9 * Math.min(dunkel, 1 - hell);
      veil.m.visible = dim.m.visible = flat > 0;
      camera.layers.set(flat === 1 ? 1 : 0);
      mirror.visible = wetReady && flat < 1 && (floorInRead || q > 0 || Math.abs(look.yaw) + Math.abs(look.pitch) > 0.01);
      covers3d.forEach((c) => {
        const on = flat > 0 && c.i === front;
        c.mesh.material = on ? c.over : c.solid;
        c.mesh.renderOrder = on ? 20 : 0;
        if (flat === 1) c.mesh.visible = on;
        else c.mesh.visible = true;
      });
      // Nur das nächste Plakat bewegt sich sichtbar, nur dessen Schatten rechnet neu.
      const next = q > 0.5 ? i + 1 : i;
      if (flat < 1) {
        if (next !== lead) lamps.forEach((l) => { l.light.shadow.needsUpdate = true; });
        else lamps[next]!.light.shadow.needsUpdate = true;
        lead = next;
      }

      const lean = 1 - flat;
      const mx = pointer.x * 0.07 * lean;
      camera.position.set(pose.x + mx * Math.cos(pose.yaw), camY + pointer.y * 0.045 * lean, pose.z - mx * Math.sin(pose.yaw));
      camera.rotation.set((look.pitch - pointer.y * 0.012) * lean, pose.yaw + (look.yaw + pointer.x * 0.02) * lean, 0);

      let lit = 0;
      lamps.forEach((l, j) => {
        // Beim ersten Blick in den Gang springt eine Röhre nach der anderen an.
        const from = FIRST_READ + 0.32 + j * 0.13;
        const on = j === 0 ? 1 : smooth(span(t, from, from + 0.05)) * (1 - 0.6 * span(t, from + 0.05, from + 0.07) * (1 - span(t, from + 0.09, from + 0.12)));
        lit += on / n;
        const hum = 1 + Math.sin(now * 9 + j * 4) * 0.004;
        l.light.intensity = 4.3 * on * hum;
        l.lamp.glass.emissiveIntensity = 0.15 + 5 * on;
        l.lamp.glow.opacity = 0.55 * on;
        const f = j === front ? flat : 0;
        l.sheet.u.uFlat.value = f * DRUCK;
        (l.sheet.mesh.parent as THREE.Group).rotation.z = (tilts[j] ?? 0) * (1 - f);
        const breeze = 0.03 * Math.sin(now * 0.8 + j);
        l.sheet.u.uCorner.value
          .set(j === 2 ? 0.16 : 0, j === 1 ? 0.2 + breeze : 0, j === 1 ? 0.12 : 0, j % 2 === 0 ? 0.2 + breeze : 0)
          .multiplyScalar(1 - f);
      });
      spill.forEach((p) => { p.intensity = 5 * lit; });
      return { open: motion > 0.55 || Math.abs(look.yaw) > 0.3, rest: flat === 1 ? 'frozen' : flat > 0 ? 'busy' : 'breeze' };
    },
  };
};
export default walk;

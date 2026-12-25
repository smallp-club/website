import * as THREE from 'three';
import { makeSheet } from '../Wall3d/materials';
import { calmShadows, softSun } from '../Wall3d/soft-shadow';
import { PX } from '../Wall3d/stage';
import { RISS_UEBER, riss } from '../PaperSkin/riss';
import { makeDaylight, makeGobo } from './light';
import { printPoster } from './print';
import type { Belegt, Build, Ctx, Poster } from './types';

const DIR = '/3d/';

/** Risskante als Bild, eine Zeile hoch: rot die Kante, grün der helle Saum, in Metern. */
function rissBild(seed: string, breite: number) {
  const { kante, saum } = riss(seed);
  const n = 512;
  const daten = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * breite;
    daten[i * 4] = THREE.DataUtils.toHalfFloat(kante(x) / PX);
    daten[i * 4 + 1] = THREE.DataUtils.toHalfFloat(saum(x) / PX);
  }
  const t = new THREE.DataTexture(daten, n, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export interface PlaceOptions {
  build: Build;
  host: HTMLElement;
  /** Kopf der Seite: gibt Größe und Nullpunkt vor. */
  head: HTMLElement;
  /** Plakat im HTML, samt Hülle, die es schräg stellt. */
  poster: HTMLElement;
  tilt: HTMLElement;
  phone: boolean;
  calm: boolean;
}

/** Der Motor für alle Orte: Kamera, Sonne, Plakat. Was da ist und was hält, baut `build`. */
export async function createPlace({ build, host, head, poster, tilt, phone, calm }: PlaceOptions) {
  calmShadows();
  const vw = head.clientWidth;
  const vh = head.clientHeight;
  const W = vw / PX;
  const H = vh / PX;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: true,
  });
  const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(vw, vh);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const textures: THREE.Texture[] = [];
  const keep = <X extends THREE.Texture>(t: X) => {
    textures.push(t);
    return t;
  };
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const load: Ctx['load'] = async (url, srgb = false, wrap = THREE.RepeatWrapping) => {
    const t = keep(
      new THREE.Texture(await loader.loadAsync(url.startsWith('/') ? url : DIR + url)),
    );
    t.flipY = false;
    t.needsUpdate = true;
    t.wrapS = t.wrapT = wrap;
    t.anisotropy = phone ? 4 : 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const [paper] = await Promise.all([
    load('plakatwand/paper-a.webp', false, THREE.MirroredRepeatWrapping),
    document.fonts.ready,
  ]);

  // Maße des Plakats ohne Schräglage. Alles in einem Zug, davon wird nichts gezeichnet.
  const before = tilt.style.cssText;
  tilt.style.transform = 'none';
  tilt.style.animation = 'none';
  const hr = head.getBoundingClientRect();
  const pr = poster.getBoundingClientRect();
  const druck = (el: HTMLElement) => {
    const t = keep(new THREE.CanvasTexture(printPoster(el, dpr)));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = phone ? 4 : 8;
    return t;
  };
  const print = druck(poster);
  const restEl = poster.querySelector<HTMLElement>('[data-rest]');
  const measureRest = (el: HTMLElement) => {
    const schief = (parseFloat(getComputedStyle(el).rotate) || 0) * (Math.PI / 180);
    el.style.rotate = 'none';
    const r = el.getBoundingClientRect();
    const map = druck(el);
    el.style.rotate = '';
    return { r, map, schief, satz: el.dataset.rest ?? '' };
  };
  const rest = restEl && measureRest(restEl);
  tilt.style.cssText = before;
  const angle = -new DOMMatrix(getComputedStyle(tilt).transform).b;
  const w = pr.width / PX;
  const h = pr.height / PX;
  const sr = head.querySelector('[data-spot]')?.getBoundingClientRect() ?? hr;
  /** Rückt nach rechts, bis sie das Plakat nicht mehr berührt, und bleibt dabei im Bild. */
  const beside = (room: number) => {
    let left = sr.left - hr.left - room;
    let right = sr.right - hr.left + room;
    const near = pr.right - hr.left + 34;
    if (sr.top - room < pr.bottom && sr.bottom + room > pr.top && left < near) {
      right = Math.max(right, Math.min(right + near - left, vw - 14));
      left = Math.min(near, right - room * 2);
    }
    return { x: (left + right) / 2, w: right - left - room * 2 };
  };
  const spotY = sr.top - hr.top + sr.height / 2;
  const free = beside(0);

  // Nullpunkt ist die Mitte der Oberkante. So liegt die Wand bei jeder Fensterhöhe gleich.
  const scene = new THREE.Scene();
  const time = { value: 0 };
  // CSS dreht um die linke obere Ecke, die Szene um die Mitte.
  const base = new THREE.Vector3(
    (pr.left - hr.left) / PX - W / 2 + (Math.cos(angle) * w) / 2 + (Math.sin(angle) * h) / 2,
    -(pr.top - hr.top) / PX + (Math.sin(angle) * w) / 2 - (Math.cos(angle) * h) / 2,
    0.003,
  );
  let hung: THREE.Group | undefined;

  const room = await build({
    scene,
    time,
    W,
    H,
    vw,
    vh,
    phone,
    calm,
    keep,
    load,
    font: getComputedStyle(poster.querySelector('h1') ?? poster).fontFamily,
    // Fugen liegen neben der Textspalte, nie darunter. Am Handy ist dafür kein Platz.
    column: phone
      ? undefined
      : ((head.querySelector<HTMLElement>('[data-inner]')?.clientWidth ?? vw) / 2 - 8) / PX,
    spot: {
      x: free.x / PX - W / 2,
      y: -spotY / PX,
      w: free.w / PX,
      h: sr.height / PX,
    },
    hang({ relief, tile, press, contact = 0.3, pins }): Poster {
      const sheet = makeSheet(
        print,
        w,
        h,
        { brickN: relief, paperA: paper, paperB: paper },
        {
          seed: 4.3 + vw * 0.001,
          segments: phone ? 70 : 110,
          time,
          crease: 0.4,
          contact,
          relief: press,
          tile,
          pins,
        },
      );
      const g = new THREE.Group();
      g.position.copy(base);
      g.rotation.z = angle;
      g.add(sheet.shadow, sheet.mesh);
      scene.add(g);
      hung = g;
      let haengt: Poster['rest'];
      if (rest) {
        const { r } = rest;
        haengt = makeSheet(
          rest.map,
          r.width / PX,
          r.height / PX,
          { brickN: relief, paperA: paper, paperB: paper },
          {
            seed: 7.9,
            segments: phone ? 70 : 110,
            time,
            crease: 0.4,
            contact: 0,
            relief: press,
            tile,
            pins,
            peel: true,
            riss: keep(rissBild(rest.satz, r.width)),
          },
        );
        haengt.u.uRip.value.set((r.height - RISS_UEBER) / PX, 0, 0, 1);
        haengt.shadow.visible = false;
        haengt.mesh.position.set(
          (r.left + r.width / 2 - pr.left - pr.width / 2) / PX,
          -(r.top + r.height / 2 - pr.top - pr.height / 2) / PX,
          0.004,
        );
        haengt.mesh.rotation.z = -rest.schief;
        g.add(haengt.mesh);
      }
      return {
        ...sheet,
        g,
        rest: haengt,
        pose(rot, px, py, dy = 0, dz = 0, swing = 0) {
          const a = angle + rot;
          const c = Math.cos(angle) - Math.cos(a);
          const s = Math.sin(angle) - Math.sin(a);
          g.position.set(base.x + c * px - s * py, base.y + s * px + c * py + dy, base.z + dz);
          g.rotation.set(swing, 0, a);
          sheet.u.uAway.value = dz;
        },
      };
    },
  });

  scene.environment = keep(makeDaylight(renderer));
  scene.environmentIntensity = room.light.env;
  const sun = new THREE.SpotLight(room.light.farbe ?? 0xfff8ee, room.light.sun, 0, 0.5, 0.35, 0);
  const aim = new THREE.Vector3(phone ? 0 : base.x * 0.45, -Math.min(H, 2.4) * 0.5, 0);
  sun.position.set(aim.x - 2.9, aim.y + 3.3, 3.1);
  sun.target.position.copy(aim);
  const reach = sun.position.distanceTo(aim);
  sun.angle = Math.min(1.1, Math.atan((Math.max(W, H) * 0.72) / reach) + 0.12);
  if (room.light.gobo) sun.map = keep(makeGobo(room.light.gobo));
  sun.castShadow = true;
  softSun(sun, 2 * reach * Math.tan(sun.angle), 1024);
  scene.add(sun, sun.target);
  const sunAt = sun.position.clone();

  const camera = new THREE.PerspectiveCamera();
  const D = 3.4;
  /** Fenster statt Kamera: Die Wand bleibt fest unter dem Text, nur was davor ist, verschiebt sich. */
  const look = (x: number, y: number) => {
    camera.position.set(x, y - H / 2, D);
    const n = 0.1 / D;
    camera.projectionMatrix.makePerspective(
      (-W / 2 - x) * n,
      (W / 2 - x) * n,
      (H / 2 - y) * n,
      (-H / 2 - y) * n,
      0.1,
      30,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  look(0, 0);

  const wx = (x: number) => x / PX - W / 2;
  /** Dieselbe Frage, aber in Metern an der Wand gestellt. */
  const inPixeln =
    (belegt: Belegt): Belegt =>
    (x, y, hw, hh) =>
      belegt((x + W / 2) * PX, -y * PX, hw * PX, hh * PX);
  // Erst hier: Bricht der Aufbau vorher ab, bleibt keine leere Leinwand zurück.
  host.appendChild(renderer.domElement);

  return {
    renderer,
    canvas: renderer.domElement,
    textures,
    /** Nur für das Standbild: Wand ohne Plakat und ohne Dinge. */
    bare() {
      for (const o of scene.children)
        if (!(o as THREE.Light).isLight && !o.userData.wall && o !== sun.target) o.visible = false;
    },
    poster: hung,
    draw: () => renderer.render(scene, camera),
    compile: () => renderer.compileAsync(scene, camera),
    avoid: room.avoid,
    sucht: room.sucht,
    inviteAt: room.halt.done + 0.4,
    /** Stelle, an der es vorgemacht wird, in CSS-Pixeln des Kopfs. */
    spot: { x: beside(room.avoid ?? 0).x, y: spotY },
    /** x und y in CSS-Pixeln des Kopfs. */
    touch: (x: number, y: number, now: number, belegt: Belegt) =>
      room.touch?.(wx(x), -y / PX, now, inPixeln(belegt)),
    point: (x: number, y: number) => room.point?.(wx(x), -y / PX),
    wipe: room.wipe,
    /** Stelle in CSS-Pixeln. */
    invite: (x: number, y: number, now: number, belegt: Belegt) =>
      room.invite(wx(x), -y / PX, now, inPixeln(belegt)),
    /** t: Sekunden seit Beginn der Szene, dt: seit dem letzten Bild. */
    update(t: number, dt: number, px: number, py: number) {
      time.value = t;
      room.halt.update(t);
      const alive = room.update?.(t, dt) ?? false;
      // Blätter bewegen sich: Die Sonne wandert ein paar Zentimeter hin und her.
      sun.position.set(
        sunAt.x + Math.sin(t * 0.62) * 0.05 + Math.sin(t * 1.37) * 0.022,
        sunAt.y + Math.sin(t * 0.81 + 1) * 0.04,
        sunAt.z,
      );
      look(px * 0.22, py * 0.12);
      return t < room.halt.done + 0.6 || alive;
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) =>
          x.dispose(),
        );
      });
      textures.forEach((x) => x.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
      // Grafikzugang sofort freigeben, Handys erlauben nur wenige gleichzeitig.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
export type PlaceScene = Awaited<ReturnType<typeof createPlace>>;

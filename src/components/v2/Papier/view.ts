import * as THREE from 'three';
import { makeSheet, TILE, type Sheet3D } from '../Wall3d/materials';
import { softSun } from '../Wall3d/soft-shadow';
import { PX } from '../Wall3d/stage';
import { random } from '../PaperSkin/papier';
import { printPoster } from '../Place/print';
import type { Studio } from './studio';

export interface SheetSpec {
  /** Das Plakat im HTML. Größe, Lage, Schräge und Druck kommen von dort. */
  el: HTMLElement;
  seed: number;
  /** Höhe über der Wand in Metern: Was später klebt, liegt höher. */
  z?: number;
  crease?: number;
  segments?: number;
  /** Wie stark der feine Schatten an der Papierkante ist, 0 bis 1. Ohne Angabe wie der Schlagschatten (`shade`). */
  edge?: number;
}

export interface Blatt extends Sheet3D {
  g: THREE.Group;
  /** Ruhelage an der Wand. */
  home: THREE.Vector3;
  angle: number;
  fade(a: number): void;
  /** Stärke des feinen Schattens an der Papierkante ändern. */
  kante(a: number): void;
  /** Der Teil, der beim Reißen hängen bleibt. */
  rest?: Sheet3D;
}

interface Act {
  t: number;
  dur: number;
  run(p: number): void;
  done?: () => void;
}

export interface ViewOptions {
  /** Feld im HTML, über das sich die Leinwand legt. */
  host: HTMLElement;
  /** Darin werden beim Ausmessen Drehungen und Animationen angehalten. */
  scope: HTMLElement;
  sheets: SheetSpec[];
  /** Ziegel unter dem Papier: Element, dessen Hintergrund bei (0, 0) mit einer Kachel beginnt. */
  brick?: HTMLElement | null;
  /** Kantenlänge einer Ziegelkachel in Metern, wenn die Wand ein Foto ist. Schaltet das Relief ebenfalls ein. */
  tile?: number;
  /** Wie dunkel der Schlagschatten auf der Wand ist. */
  shade?: number;
  light?: number;
  calm: boolean;
}

const D = 3.4;

/** Lage eines Plakats ohne Drehung, dazu sein Winkel und sein Druck. */
function survey(scope: HTMLElement, host: HTMLElement, els: HTMLElement[], dpr: number) {
  scope.dataset.mass = 'steht';
  const box = host.getBoundingClientRect();
  const lage = els.map((el) => {
    const r = el.getBoundingClientRect();
    let angle = 0;
    for (let n: HTMLElement | null = el; n && n !== scope; n = n.parentElement) {
      const css = getComputedStyle(n);
      const m = new DOMMatrix(css.transform);
      angle += Math.atan2(m.b, m.a);
      if (css.rotate !== 'none') angle += (parseFloat(css.rotate) * Math.PI) / 180;
    }
    return {
      x: r.left + r.width / 2 - box.left - box.width / 2,
      y: r.top + r.height / 2 - box.top - box.height / 2,
      angle,
    };
  });
  scope.dataset.mass = 'flach';
  const out = els.map((el, i) => {
    const r = el.getBoundingClientRect();
    return { ...lage[i]!, w: r.width, h: r.height, print: printPoster(el, dpr) };
  });
  delete scope.dataset.mass;
  return { box, out };
}

export function createView(studio: Studio, o: ViewOptions) {
  // Bildschirmgroße Bühnen bekommen etwas weniger Punkte, damit auch ältere Geräte mitkommen.
  const dpr = Math.min(
    studio.dpr,
    Math.sqrt((studio.phone ? 1.6e6 : 4e6) / (o.host.offsetWidth * o.host.offsetHeight || 1)),
  );
  const { box, out } = survey(
    o.scope,
    o.host,
    o.sheets.map((s) => s.el),
    studio.dpr,
  );
  const W = box.width / PX;
  const H = box.height / PX;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(box.width * dpr);
  canvas.height = Math.round(box.height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('keine Leinwand');

  const scene = new THREE.Scene();
  scene.environment = studio.env;
  scene.environmentIntensity = 0.62 * (o.light ?? 1);
  const time = { value: 0 };
  const own: THREE.Texture[] = [];

  let tileAt = new THREE.Vector2();
  if (o.brick) {
    const b = o.brick.getBoundingClientRect();
    tileAt = new THREE.Vector2(
      (box.left + box.width / 2 - b.left) / PX,
      TILE - ((box.top + box.height / 2 - b.top) / PX),
    );
  }

  // Die Wand selbst ist HTML. Hier fängt nur ein unsichtbarer Schirm die Schatten auf.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.2, H * 1.2),
    new THREE.ShadowMaterial({ color: 0x080605, opacity: o.shade ?? 0.6, depthWrite: false }),
  );
  floor.receiveShadow = true;
  floor.renderOrder = -1;
  scene.add(floor);

  const texture = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = studio.phone ? 4 : 8;
    own.push(t);
    return t;
  };

  const blatt = (i: number, ink?: THREE.Texture | null): Blatt => {
    const spec = o.sheets[i]!;
    const m = out[i]!;
    const rnd = random(spec.seed);
    const map = ink ?? texture(m.print);
    const w = m.w / PX;
    const h = m.h / PX;
    const sheet = makeSheet(map, w, h, studio.tex, {
      seed: spec.seed * 1.37 + 2.1,
      paper: rnd() < 0.5 ? 'a' : 'b',
      peel: true,
      fade: true,
      time,
      segments: spec.segments ?? (studio.phone ? 64 : 104),
      crease: spec.crease ?? 0.5 + rnd() * 0.16,
      relief: o.brick || o.tile ? 0.34 : 0,
      tile: o.tile ? new THREE.Vector2(o.tile, o.tile) : undefined,
      tileAt,
      // Helle Wand, heller Schatten: beides hängt an derselben Zahl.
      contact: spec.edge ?? o.shade ?? 0.6,
      // Jeder Bogen bekommt seine eigene Stelle im Knitterfoto.
      grain: new THREE.Vector4(rnd() * 2, rnd() * 2, rnd() * 6.28, 0.75 + rnd() * 0.7),
    });
    const g = new THREE.Group();
    const home = new THREE.Vector3(m.x / PX, -m.y / PX, 0.003 + (spec.z ?? 0));
    const angle = -m.angle;
    g.position.copy(home);
    g.rotation.z = angle;
    g.add(sheet.shadow, sheet.mesh);
    scene.add(g);
    const mat = sheet.mesh.material as THREE.MeshStandardMaterial;
    const wirft = sheet.mesh.castShadow;
    return {
      ...sheet,
      g,
      home,
      angle,
      kante(a) {
        (sheet.shadow.material as THREE.ShaderMaterial).uniforms.uContact!.value = a;
      },
      fade(a) {
        mat.opacity = a;
        g.visible = a > 0;
        // Was noch nicht zu sehen ist, wirft auch keinen Schatten.
        sheet.mesh.castShadow = wirft && a > 0.5;
      },
    };
  };
  const blaetter = o.sheets.map((_, i) => blatt(i));

  const reach = Math.max(W, H);
  const sun = new THREE.SpotLight(0xfffaf2, 3 * (o.light ?? 1), 0, 0.5, 0.35, 0);
  sun.position.set(-2.9, 3.3, 3.1);
  const far = sun.position.length();
  sun.angle = Math.min(1.1, Math.atan((reach * 0.72) / far) + 0.1);
  sun.castShadow = true;
  softSun(sun, 2 * far * Math.tan(sun.angle), studio.phone || reach < 1.6 ? 1024 : 1536);
  scene.add(sun, sun.target);

  // Fenster statt Kamera: Ein Pixel an der Wand bleibt genau ein Pixel der Seite.
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = D;
  const n = 0.1 / D;
  camera.projectionMatrix.makePerspective((-W / 2) * n, (W / 2) * n, (H / 2) * n, (-H / 2) * n, 0.1, 20);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

  const acts = new Set<Act>();
  let awake = true;

  const view = {
    studio,
    scene,
    camera,
    canvas,
    ctx,
    W,
    H,
    calm: o.calm,
    seen: true,
    time,
    blaetter,
    /** Fensterpunkt in Metern an der Wand. */
    at(clientX: number, clientY: number) {
      const r = canvas.getBoundingClientRect();
      return { x: (clientX - r.left) / PX - W / 2, y: H / 2 - (clientY - r.top) / PX };
    },
    /** Spielt etwas ab. Bei weniger Bewegung steht sofort das Ende da. */
    play(dur: number, run: (p: number) => void, done?: () => void, delay = 0): Act {
      const act: Act = { t: -delay, dur, run, done };
      if (o.calm) {
        run(1);
        done?.();
        view.touch();
        return act;
      }
      if (delay <= 0) run(0);
      acts.add(act);
      view.touch();
      return act;
    },
    stop(act?: Act) {
      if (act) acts.delete(act);
    },
    /** Es hat sich etwas geändert, bitte noch einmal zeichnen. */
    touch() {
      awake = true;
      studio.wake();
    },
    step(dt: number): boolean {
      if (!awake) return false;
      time.value += dt;
      for (const a of [...acts]) {
        a.t += dt;
        if (a.t < 0) continue;
        const p = Math.min(1, a.t / a.dur);
        a.run(p);
        if (p < 1) continue;
        acts.delete(a);
        a.done?.();
      }
      awake = acts.size > 0;
      return true;
    },
    draw: () => studio.draw(view),
    /**
     * Zerlegt ein Blatt in den Rest, der hängen bleibt, und das Stück, das abgeht.
     * Zu sehen ist davon erst etwas, wo sich der Bogen löst.
     */
    split(b: Blatt, top: number, slope: number, bow: number) {
      const spec = blaetter.indexOf(b);
      const twin = blatt(spec, (b.mesh.material as THREE.MeshStandardMaterial).map);
      b.u.uTear.value.set(0, -1, 99);
      twin.u.uTear.value = b.u.uTear.value;
      twin.u.uSeed.value = b.u.uSeed.value;
      twin.u.uRip.value.set(top, slope, bow, 1);
      twin.shadow.visible = false;
      b.u.uRip.value.set(top, slope, bow, -1);
      b.rest = twin;
      return twin;
    },
    /** Der Text im HTML hat sich geändert: Blatt neu bedrucken, Größe bleibt. */
    reprint(b: Blatt) {
      const spec = o.sheets[blaetter.indexOf(b)];
      const map = (b.mesh.material as THREE.MeshStandardMaterial).map;
      if (!spec || !map) return;
      o.scope.dataset.mass = 'flach';
      map.image = printPoster(spec.el, studio.dpr);
      delete o.scope.dataset.mass;
      map.needsUpdate = true;
    },
    dispose() {
      acts.clear();
      studio.remove(view);
      // Der Quast gehört der Werkstatt, nicht dieser Bühne.
      scene.children.filter((x) => x.userData.geteilt).forEach((x) => scene.remove(x));
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((k) => k.dispose());
        if (m.customDepthMaterial) m.customDepthMaterial.dispose();
      });
      own.forEach((t) => t.dispose());
      sun.shadow.map?.dispose();
      canvas.remove();
      // Safari gibt den Speicher einer Leinwand erst frei, wenn sie leer ist.
      canvas.width = canvas.height = 0;
    },
  };
  studio.add(view);
  return view;
}

export type View = ReturnType<typeof createView>;

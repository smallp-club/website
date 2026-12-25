import * as THREE from 'three';
import { makeBrush, type Brush } from '../Wall3d/brush';
import type { SheetTextures } from '../Wall3d/materials';
import { calmShadows } from '../Wall3d/soft-shadow';
import { makeDaylight } from '../Place/light';
import type { View } from './view';

const DIR = '/3d/plakatwand/';

/**
 * Eine Werkstatt für alle Plakate einer Seite: ein Grafikzugang, ein Satz Papier,
 * ein Quast. Jedes Plakat hat seine eigene kleine Leinwand im Seitenfluss und
 * scrollt deshalb ohne Verzug mit. Gezeichnet wird nur, was sich gerade bewegt.
 */
export interface Studio {
  renderer: THREE.WebGLRenderer;
  tex: SheetTextures;
  env: THREE.Texture;
  dpr: number;
  phone: boolean;
  brush(): Brush;
  add(v: View): void;
  remove(v: View): void;
  draw(v: View): void;
  wake(): void;
}

async function open(): Promise<{ studio: Studio; close(): void }> {
  calmShadows();
  const phone = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    failIfMajorPerformanceCaveat: true,
  });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);

  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const load = async (url: string, wrap: THREE.Wrapping) => {
    const t = new THREE.Texture(await loader.loadAsync(DIR + url));
    t.flipY = false;
    t.wrapS = t.wrapT = wrap;
    t.anisotropy = phone ? 4 : 8;
    t.needsUpdate = true;
    return t;
  };
  const [paperA, paperB, brickN] = await Promise.all([
    load('paper-a.webp', THREE.MirroredRepeatWrapping),
    load('paper-b.webp', THREE.MirroredRepeatWrapping),
    load('brick-normal.webp', THREE.RepeatWrapping),
  ]);
  const env = makeDaylight(renderer);

  const views = new Set<View>();
  const size = new THREE.Vector2();
  let brush: Brush | undefined;
  let frame = 0;
  let last = 0;

  const gl = renderer.getContext();
  const draw = (v: View) => {
    if (gl.isContextLost()) return;
    const { width: w, height: h } = v.canvas;
    renderer.getSize(size);
    if (size.x < w || size.y < h) renderer.setSize(Math.max(size.x, w), Math.max(size.y, h), false);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.render(v.scene, v.camera);
    v.ctx.clearRect(0, 0, w, h);
    v.ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let busy = false;
    for (const v of views) {
      if (!v.step(dt)) continue;
      busy = true;
      if (v.seen) draw(v);
    }
    frame = busy && !document.hidden ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', wake);
  // Nimmt das Gerät uns die Grafik weg, übernimmt überall wieder das HTML-Plakat.
  const lost = () => {
    cancelAnimationFrame(frame);
    shared = undefined;
    for (const v of [...views]) v.canvas.dispatchEvent(new Event('contextlost'));
  };
  renderer.domElement.addEventListener('webglcontextlost', lost, { once: true });
  // Zum Prüfen: Bild für Bild weiterdrehen statt in Echtzeit.
  if (process.env.NODE_ENV !== 'production')
    (window as unknown as { papier?: unknown }).papier = {
      views,
      halt() {
        cancelAnimationFrame(frame);
        frame = -1;
      },
      go(dt: number) {
        for (const v of views) if (v.step(dt)) draw(v);
        frame = -1;
      },
      weiter() {
        frame = 0;
        wake();
      },
    };

  const studio: Studio = {
    renderer,
    tex: { paperA, paperB, brickN },
    env,
    dpr: Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2),
    phone,
    brush() {
      if (!brush) {
        brush = makeBrush(phone ? 1800 : 3600);
        brush.group.userData.geteilt = true;
        brush.group.visible = false;
      }
      return brush;
    },
    add(v) {
      views.add(v);
    },
    remove(v) {
      views.delete(v);
    },
    draw,
    wake,
  };
  return {
    studio,
    close() {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', wake);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      [paperA, paperB, brickN, env].forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

let shared: ReturnType<typeof open> | undefined;
let users = 0;

/** Betritt die Werkstatt. Wer fertig ist, ruft `leaveStudio`, der Letzte macht das Licht aus. */
export async function enterStudio(): Promise<Studio> {
  users++;
  shared ??= open();
  try {
    return (await shared).studio;
  } catch (err) {
    shared = undefined;
    users--;
    throw err;
  }
}

export function leaveStudio() {
  users--;
  // Beim Seitenwechsel kommt gleich das nächste Plakat, dann bleibt alles stehen.
  setTimeout(() => {
    if (users > 0 || !shared) return;
    const old = shared;
    shared = undefined;
    void old.then((s) => s.close());
  }, 5000);
}

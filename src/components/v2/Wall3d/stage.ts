import * as THREE from 'three';
import { calmShadows } from './soft-shadow';
import { drawPoster, drawScrap, type Fonts } from './poster-canvas';
import type { WallTextures } from './materials';
import type { PosterChapter } from './types';

/** So viele CSS-Pixel sind ein Meter Wand. */
export const PX = 380;
export const vec2 = () => new THREE.Vector2();
export const FOV = 35;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Lage des Bogens im Fenster, in CSS-Pixeln. */
export interface Layout {
  vw: number;
  vh: number;
  w: number;
  h: number;
  /** Abstand der Bogenmitte von der Fenstermitte, nach unten positiv. */
  shift: number;
  phone: boolean;
}

export interface SceneApi {
  /**
   * look: zusätzlicher Blick aus Ziehen oder Handybewegung, in Bogenmaß.
   * open: Umsehen ist möglich. rest: Was passiert ohne Scrollen? 'frozen' nichts,
   * 'breeze' nur leichter Wind, 'busy' eine laufende Bewegung.
   */
  update(progress: number, time: number, pointer: THREE.Vector2, look: { yaw: number; pitch: number }): { open: boolean; rest: 'frozen' | 'breeze' | 'busy' };
}
export type SceneFactory = (s: Stage) => SceneApi;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  tex: WallTextures;
  posters: THREE.Texture[];
  scraps: THREE.Texture[];
  layout: Layout;
  fonts: Fonts;
  time: THREE.IUniform<number>;
  /** Kameraabstand, bei dem ein Leinwand-Pixel ein Bildschirm-Pixel ist. */
  distance: number;
  loadTexture(url: string, srgb?: boolean): Promise<THREE.Texture>;
  /** Alle Bilder, die auf den Grafikchip müssen. */
  textures(): THREE.Texture[];
}

const DIR = '/3d/plakatwand/';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

/**
 * Die Schriftliste enthält auch Ersatzschriften wie Arial. Fehlt so eine auf dem
 * Gerät (Android), meldet der Browser einen Fehler, obwohl unsere Schrift da ist.
 */
const loadFont = (font: string) => document.fonts.load(font).catch(() => []);

/** Kleine Lichtumgebung: warme Laterne, kühler Himmel. Nur dafür da, dass Nasses glänzt. */
function makeEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x0d1013);
  const panel = (color: number, k: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(0xffd9a6, 9, 2.4, 1.2, -4, 4, 5);
  panel(0x9fc2e0, 1.6, 9, 3, 3, 6, 5);
  panel(0xffb673, 2.2, 1, 3, 7, 0, 4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const t = pmrem.fromScene(env, 0.03).texture;
  pmrem.dispose();
  return t;
}

export async function createStage(mount: HTMLElement, layout: Layout, chapters: readonly PosterChapter[], fonts: Fonts, lite = false) {
  calmShadows();
  const renderer = new THREE.WebGLRenderer({ antialias: !lite, powerPreference: lite ? 'default' : 'high-performance', failIfMajorPerformanceCaveat: !lite });
  const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(layout.vw, layout.vh);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  mount.appendChild(renderer.domElement);

  // ImageBitmap entpackt im Hintergrund, ein normales Bild erst beim Hochladen.
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const loaded: THREE.Texture[] = [];
  const loadTexture = async (url: string, srgb = false) => {
    const t = new THREE.Texture(await loader.loadAsync(url));
    t.flipY = false;
    t.needsUpdate = true;
    loaded.push(t);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(layout.phone ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // Die Papierfalten sind nicht kachelbar, gespiegelt fällt keine Naht auf.
  const mirror = (t: THREE.Texture) => {
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    return t;
  };
  const [brick, brickN, brickArm, paperA, paperB, ...photos] = await Promise.all([
    loadTexture(`${DIR}brick-color.webp`, true),
    loadTexture(`${DIR}brick-normal.webp`),
    loadTexture(`${DIR}brick-arm.webp`),
    loadTexture(`${DIR}paper-a.webp`).then(mirror),
    loadTexture(`${DIR}paper-b.webp`).then(mirror),
    ...chapters.map((c) => (c.img ? loadImage(`/_next/image?url=${encodeURIComponent(c.img.src)}&w=${layout.phone ? 640 : 828}&q=75`) : Promise.resolve(null))),
    loadFont(`700 40px ${fonts.display}`),
    loadFont(`500 16px ${fonts.display}`),
    loadFont(`400 40px ${fonts.number}`),
    loadFont(`400 17px ${fonts.body}`),
  ]);

  const print = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(layout.phone ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const posters = chapters.map((c, i) => print(drawPoster(c, layout.w, layout.h, dpr, fonts, (photos[i] as HTMLImageElement | null) ?? null)));
  const scraps = Array.from({ length: 6 }, (_, i) => print(drawScrap(i)));

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(FOV, layout.vw / layout.vh, 0.1, 60);
  const distance = layout.vh / PX / 2 / Math.tan((FOV * Math.PI) / 360);

  const stage: Stage = {
    renderer,
    scene,
    camera,
    tex: { brick, brickN, brickArm, paperA, paperB },
    posters,
    scraps,
    layout,
    fonts,
    time: { value: 0 },
    distance,
    loadTexture,
    textures: () => [...loaded, ...posters, ...scraps],
  };

  const dispose = () => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((x) => x.dispose());
    });
    [...posters, ...scraps, ...loaded].forEach((t) => t.dispose());
    scene.environment?.dispose();
    renderer.dispose();
    // Grafikzugang sofort freigeben, Handys erlauben nur wenige gleichzeitig.
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
  return { stage, dispose };
}

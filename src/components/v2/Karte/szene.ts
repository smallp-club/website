import * as THREE from 'three';
import { flat, settle, slap, unroll } from '../Papier/griffe';
import type { Blatt } from '../Papier/view';
import { makeDaylight } from '../Place/light';
import { makeSheet, makeWall } from '../Wall3d/materials';
import { calmShadows, softSun } from '../Wall3d/soft-shadow';
import { lerp, smooth, span } from '../Wall3d/stage';
import { BREIT, HOCH, type Teil } from './motiv';

/** So viele Bildpunkte des fertigen Bildes sind ein Meter Wand. */
const PX = 900;
const W = BREIT / PX;
const H = HOCH / PX;
/** Abstand der Kamera am Ende. */
const D = 3.4;

/** Länge des Films in Sekunden. Der letzte Moment ist zugleich das Bild. */
export const DAUER = 6.4;

/**
 * Die Karte als kleiner Film: Plakat abrollen, Name draufkleben, Datum drauf.
 * Jeder Zeitpunkt lässt sich einzeln zeichnen, darum kommen Vorschau, Bild und Video aus derselben Szene.
 */
export async function baueSzene(canvas: HTMLCanvasElement, teile: Teil[], handy: boolean) {
  calmShadows();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    failIfMajorPerformanceCaveat: true,
  });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const lader = new THREE.ImageBitmapLoader();
  lader.setOptions({
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const lade = async (url: string, wrap: THREE.Wrapping) => {
    const t = new THREE.Texture(await lader.loadAsync(url));
    t.flipY = false;
    t.wrapS = t.wrapT = wrap;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  const [paperA, paperB, brick, brickN, brickArm] = await Promise.all([
    lade('/3d/plakatwand/paper-a.webp', THREE.MirroredRepeatWrapping),
    lade('/3d/plakatwand/paper-b.webp', THREE.MirroredRepeatWrapping),
    lade('/3d/plakatwand/brick-color.webp', THREE.RepeatWrapping),
    lade('/3d/plakatwand/brick-normal.webp', THREE.RepeatWrapping),
    lade('/3d/plakatwand/brick-arm.webp', THREE.RepeatWrapping),
  ]);
  brick.colorSpace = THREE.SRGBColorSpace;
  const tex = { paperA, paperB, brick, brickN, brickArm };
  const eigene: THREE.Texture[] = Object.values(tex);

  const scene = new THREE.Scene();
  const env = makeDaylight(renderer);
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(
    (Math.atan(H / 2 / D) * 360) / Math.PI,
    W / H,
    0.1,
    20,
  );

  // Dieselbe Ziegelwand wie auf der Startseite. Größer als das Bild, weil die Kamera am Anfang weiter weg steht.
  const wand = makeWall(W * 1.8, H * 1.5, tex, 0xa8918a);
  scene.add(wand.mesh);

  const zeit = { value: 0 };
  const blaetter = teile.map((t, i): Blatt => {
    const map = new THREE.CanvasTexture(t.druck);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    eigene.push(map);
    const w = t.w / PX;
    const h = t.h / PX;
    const plakat = t.art === 'plakat';
    const sheet = makeSheet(map, w, h, tex, {
      seed: 3.7 + i * 5.3,
      paper: i % 2 ? 'b' : 'a',
      peel: true,
      fade: true,
      time: zeit,
      segments: plakat ? 120 : 90,
      crease: plakat ? 0.5 : 0.62,
      // Unter dem Papier zeichnen sich die Fugen ab, unter dem Streifen kaum noch.
      relief: plakat ? 0.3 : 0.1,
      contact: plakat ? 0.6 : 0.22,
      grain: new THREE.Vector4(0.13 + i * 0.37, 0.41 + i * 0.29, i * 1.9, plakat ? 0.95 : 1.15),
    });
    const g = new THREE.Group();
    const home = new THREE.Vector3(
      (t.x - BREIT / 2) / PX,
      (HOCH / 2 - t.y) / PX,
      0.003 + i * 0.0035,
    );
    g.add(sheet.shadow, sheet.mesh);
    scene.add(g);
    const mat = sheet.mesh.material as THREE.MeshStandardMaterial;
    const b: Blatt = {
      ...sheet,
      g,
      home,
      angle: (-t.winkel * Math.PI) / 180,
      kante(a) {
        (sheet.shadow.material as THREE.ShaderMaterial).uniforms.uContact!.value = a;
      },
      fade(a) {
        mat.opacity = a;
        g.visible = a > 0;
        sheet.mesh.castShadow = a > 0.5;
      },
    };
    return b;
  });

  const sonne = new THREE.SpotLight(0xfff4e4, 4, 0, 0.5, 1, 0);
  sonne.position.set(-2.3, 2.5, 3.2);
  sonne.angle = 0.4;
  sonne.castShadow = true;
  softSun(sonne, 2 * sonne.position.length() * Math.tan(sonne.angle), handy ? 1024 : 2048);
  scene.add(sonne, sonne.target);

  const buehne = { scene, H };

  /** Zeichnet den Moment `t` in Sekunden. */
  function zeichne(t: number) {
    zeit.value = t;
    let start = 1.95;
    blaetter.forEach((b, i) => {
      const art = teile[i]!.art;
      if (art === 'plakat') {
        const p = lerp(0.1, 1, span(t, 0.1, 1.95));
        if (p >= 1) flat(b);
        else unroll(buehne, b, Math.max(p, 0.1));
        return;
      }
      if (art === 'streifen') {
        const p = span(t, start, start + 0.75);
        start += 0.42;
        if (p >= 1) flat(b);
        else slap(b, p, { side: i % 2 ? 1 : -1, at: i % 2 ? -0.1 : 0.12 });
        return;
      }
      start += 0.35;
      const p = span(t, start, start + 0.45);
      if (p >= 1) flat(b);
      else {
        settle(b, p);
        b.fade(smooth(span(p, 0, 0.18)));
      }
    });
    // Die Kamera tritt langsam heran, das Fensterlicht wandert eine Handbreit.
    const nah = smooth(span(t, 0, 5));
    camera.position.set(lerp(0.34, 0, nah), lerp(-0.16, 0, nah), lerp(D * 1.16, D, nah));
    camera.lookAt(0, 0, 0);
    camera.rotation.z = lerp(0.022, 0, nah);
    sonne.target.position.set(
      lerp(-0.34, 0.05, smooth(span(t, 0, DAUER))),
      lerp(0.16, 0.02, nah),
      0,
    );
    scene.environmentIntensity = lerp(0.4, 0.5, smooth(span(t, 0, 2.6)));
    renderer.render(scene, camera);
  }

  return {
    zeichne,
    groesse(w: number, h: number) {
      renderer.setSize(w, h, false);
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((k) =>
          k.dispose(),
        );
        m.customDepthMaterial?.dispose();
      });
      eigene.forEach((t) => t.dispose());
      env.dispose();
      sonne.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Szene = Awaited<ReturnType<typeof baueSzene>>;

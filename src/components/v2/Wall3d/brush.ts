import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Schwarzer Lack, an den Kanten bis aufs Holz abgestoßen, mit altem Kleister darauf. */
function wornLacquer(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 320;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#1d1a18';
    g.fillRect(0, 0, 1024, 320);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '70,62,55' : '4,4,4'},${0.06 + Math.random() * 0.2})`;
      g.fillRect(Math.random() * 1024 - 60, Math.random() * 320, 40 + Math.random() * 260, 0.8 + Math.random() * 1.6);
    }
    for (let i = 0; i < 520; i++) {
      const edge = Math.random();
      const x = edge < 0.35 ? Math.random() ** 3 * 60 : edge < 0.7 ? 1024 - Math.random() ** 3 * 60 : Math.random() * 1024;
      const y = edge < 0.7 ? Math.random() * 320 : Math.random() > 0.5 ? Math.random() ** 3 * 34 : 320 - Math.random() ** 3 * 34;
      g.fillStyle = `rgba(150,112,72,${0.25 + Math.random() * 0.5})`;
      g.beginPath();
      g.ellipse(x, y, 1 + Math.random() * 9, 0.8 + Math.random() * 3, Math.random() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(226,222,208,${0.35 + Math.random() * 0.5})`;
      const r = Math.random() ** 3 * 13 + 1.2;
      g.beginPath();
      g.ellipse(Math.random() * 1024, Math.random() * 320, r, r * (0.6 + Math.random() * 0.5), 0, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.5, 1 / 0.15);
  t.offset.set(0.5, 0.5);
  return t;
}

/** Helles Buchenholz, an den Kanten dunkel vom Anfassen, ein paar Spritzer Kleister. */
function beech(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 320;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#c79c64';
    g.fillRect(0, 0, 1024, 320);
    for (let i = 0; i < 520; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.55 ? '238,208,158' : '104,64,28'},${0.05 + Math.random() * 0.13})`;
      g.fillRect(Math.random() * 1200 - 200, Math.random() * 320, 120 + Math.random() * 620, 0.7 + Math.random() * 2.2);
    }
    const rim = g.createRadialGradient(512, 160, 120, 512, 160, 560);
    rim.addColorStop(0, 'rgba(70,40,16,0)');
    rim.addColorStop(1, 'rgba(70,40,16,.42)');
    g.fillStyle = rim;
    g.fillRect(0, 0, 1024, 320);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(240,236,222,${0.3 + Math.random() * 0.4})`;
      const r = Math.random() ** 3 * 9 + 1;
      g.beginPath();
      g.ellipse(Math.random() * 1024, 200 + Math.random() * 120, r, r * 0.8, 0, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.5, 1 / 0.15);
  t.offset.set(0.5, 0.5);
  return t;
}

/**
 * Kleisterquast am Stiel, wie ihn Plakatierer benutzen. Der Stiel läuft nach
 * unten aus dem Bild, darum fehlt keine Hand. Die Borsten biegen sich gegen
 * die Zugrichtung.
 */
export function makeBrush(n: number) {
  const group = new THREE.Group();
  const head = new THREE.Group();
  group.add(head);

  const lacquer = new THREE.MeshPhysicalMaterial({ map: wornLacquer(), roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const block: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.15, 0.055, 4, 0.012), lacquer);
  const bp = block.geometry.getAttribute('position');
  const buv = block.geometry.getAttribute('uv');
  for (let i = 0; i < bp.count; i++) buv.setXY(i, bp.getX(i), bp.getY(i));
  block.position.z = 0.165;
  block.castShadow = true;
  head.add(block);
  const rim = new THREE.Mesh(new RoundedBoxGeometry(0.49, 0.142, 0.03, 3, 0.008), new THREE.MeshStandardMaterial({ color: 0x4b3421, roughness: 0.8 }));
  rim.position.z = 0.128;
  head.add(rim);

  const L = 0.125;
  const geo = new THREE.CylinderGeometry(0.0012, 0.0026, L, 5, 6, true);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -L / 2);
  const drag = { value: new THREE.Vector2() };
  const press = { value: 0 };
  const inject = (sh: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => {
    sh.uniforms.uDrag = drag;
    sh.uniforms.uPress = press;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uDrag; uniform float uPress; attribute vec2 aRoot; attribute float aRnd;')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
         float t = clamp(-position.z / ${L.toFixed(3)}, 0., 1.);
         float t2 = t * t;
         transformed.xy += aRoot * vec2(.1, .3) * t2 * (.5 + uPress) + uDrag * t2 * (.75 + aRnd * .5);
         transformed.xy += (vec2(aRnd, fract(aRnd * 7.3)) - .5) * .022 * t2;
         transformed.z += t2 * uPress * (.018 + aRnd * .014);`,
      );
  };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  mat.onBeforeCompile = inject;
  mat.customProgramCacheKey = () => 'smallp-bristle';
  const bristles = new THREE.InstancedMesh(geo, mat, n);
  const roots = new Float32Array(n * 2);
  const rnd = new Float32Array(n);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * 0.47;
    const y = (Math.random() - 0.5) * 0.125;
    roots[i * 2] = x;
    roots[i * 2 + 1] = y;
    const r = Math.random();
    rnd[i] = r;
    m4.makeTranslation(x, y, L + 0.002 - (r > 0.9 ? 0.012 : 0));
    bristles.setMatrixAt(i, m4);
    const g = 0.42 + r * 0.5;
    col.setRGB(g * 1.02, g * 0.97, g * 0.86);
    bristles.setColorAt(i, col);
  }
  geo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(roots, 2));
  geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 1));
  bristles.frustumCulled = false;
  bristles.receiveShadow = true;
  head.add(bristles);
  // Statt tausender Borsten wirft ein Kern den Schatten.
  const core = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.15, 0.13, 4, 0.03), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  core.position.z = 0.08;
  core.castShadow = true;
  head.add(core);

  // Stiel mit Holzmaserung
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 1024;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#a9824f';
    g.fillRect(0, 0, 64, 1024);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.6 ? '235,205,150' : '70,42,18'},${0.05 + Math.random() * 0.14})`;
      g.fillRect(Math.random() * 64, Math.random() * 1024 - 200, 0.6 + Math.random() * 1.8, 120 + Math.random() * 500);
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = 'rgba(235,232,220,.5)';
      g.fillRect(Math.random() * 64, 800 + Math.random() * 224, 1 + Math.random() * 4, 2 + Math.random() * 9);
    }
  }
  const wood = new THREE.CanvasTexture(c);
  wood.colorSpace = THREE.SRGBColorSpace;
  const pole = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 4, 20), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 }));
  stick.position.y = -2;
  stick.castShadow = true;
  pole.add(stick);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0x8b8d8c, metalness: 0.9, roughness: 0.38 }));
  socket.position.y = -0.04;
  socket.castShadow = true;
  pole.add(socket);
  pole.position.z = 0.2;
  group.add(pole);

  let grip: THREE.MeshStandardMaterial | undefined;
  const down = new THREE.Vector3(0, -1, 0);
  const dir = new THREE.Vector3();
  return {
    group,
    head,
    /** Mit Stiel: der schwarze Kleisterquast. Ohne: eine Tapezierbürste aus Holz für die Hand. */
    onPole(on: boolean) {
      pole.visible = on;
      block.material = on ? lacquer : (grip ??= new THREE.MeshStandardMaterial({ map: beech(), roughness: 0.62 }));
    },
    /** Stiel zeigt auf den Punkt, an dem der Plakatierer steht (im Raum der Gruppe). */
    aim(x: number, y: number, z: number) {
      dir.set(x, y, z).normalize();
      pole.quaternion.setFromUnitVectors(down, dir);
    },
    drag: drag.value,
    press,
  };
}
export type Brush = ReturnType<typeof makeBrush>;

import * as THREE from 'three';

/** Weiche Schatten im Sonnenlicht: Laub vor dem Fenster oder das Fensterkreuz selbst. */
export function makeGobo(kind: 'laub' | 'fenster'): THREE.CanvasTexture {
  // Klein gezeichnet und groß geworfen: die Unschärfe kommt von allein, ohne Filter.
  const s = 192;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  let a = 7;
  const rnd = () => ((a = (a * 16807) % 2147483647) & 0xffff) / 0xffff;
  if (g) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, s, s);
    if (kind === 'fenster') {
      g.fillStyle = 'rgba(40,62,66,.8)';
      g.translate(s / 2, s / 2);
      g.rotate(0.32);
      for (const x of [-74, -24, 26, 76]) g.fillRect(x, -s, 7, s * 2);
      for (const y of [-58, 22]) g.fillRect(-s, y, s * 2, 6);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    const twigs = kind === 'laub' ? 13 : 5;
    for (let t = 0; t < twigs; t++) {
      // Zweige kommen von oben rechts, die Mitte mit dem Plakat bleibt heller.
      let x = s * (0.25 + rnd() * 0.85);
      let y = s * (rnd() * 0.5 - 0.12);
      let dir = 2.2 + rnd() * 1.1;
      for (let i = 0; i < 12; i++) {
        x += Math.cos(dir) * 7;
        y += Math.sin(dir) * 7;
        dir += (rnd() - 0.5) * 0.35;
        for (const side of [-1, 1]) {
          const d = dir + side * (0.7 + rnd() * 0.4);
          g.fillStyle = `rgba(38,60,58,${0.34 + rnd() * 0.3})`;
          g.beginPath();
          g.ellipse(
            x + Math.cos(d) * 5,
            y + Math.sin(d) * 5,
            5.5 + rnd() * 2,
            1.9 + rnd(),
            d,
            0,
            7,
          );
          g.fill();
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  return t;
}

/** Himmel, Wand gegenüber und ein helles Fenster, das sich in Glasur und Lack spiegelt. */
export function makeDaylight(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x9fb1b4);
  const panel = (
    color: number,
    k: number,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(0xf3f8ff, 5, 1.5, 3.2, -3.4, 3, 4.6);
  panel(0xf3f8ff, 5, 1.5, 3.2, -1.6, 3.4, 5);
  panel(0xffe9c8, 1.6, 12, 4, 2, -5, 4);
  panel(0x35484a, 1, 5, 6, 6, 0, 4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const t = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  env.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  return t;
}

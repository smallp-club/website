import * as THREE from 'three';

/** Halbmesser in Metern. */
export const stickerSize = (phone: boolean) => (phone ? 0.115 : 0.15);
const KINDS = [
  { bg: '#7bdcb5', ink: '#0f2b26', lines: ['no measure,', 'no pressure.'] },
  { bg: '#1d5556', ink: '#f7f6f2', lines: ['small p', 'club'] },
  { bg: '#fdfcf8', ink: '#161616', lines: ['auch', 'ohne-glied.'] },
] as const;

function draw(k: (typeof KINDS)[number], font: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#fdfcf8';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = k.bg;
    g.beginPath();
    g.arc(128, 128, 116, 0, 7);
    g.fill();
    g.fillStyle = k.ink;
    g.textAlign = 'center';
    let size = 60;
    do g.font = `700 ${--size}px ${font}`;
    while (Math.max(...k.lines.map((l) => g.measureText(l).width)) > 178);
    k.lines.forEach((l, i) => g.fillText(l, 128, 128 + size * (i - 0.5) * 1.02 + size * 0.32));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Sticker: fliegen heran, werden angedrückt, ein Rand bleibt eine Spur offen. */
export function makeStickers(font: string, R: number, max = 24) {
  const group = new THREE.Group();
  // Kreisfläche mit Ringen, sonst kann sich der Rand nicht biegen.
  const ring = new THREE.RingGeometry(0.0001, R, 48, 8);
  const p = ring.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const edge = Math.max(0, (p.getX(i) * 0.8 + p.getY(i) * 0.6) / R - 0.62);
    p.setZ(i, 0.002 + edge * edge * 0.16);
  }
  ring.computeVertexNormals();
  const mats = KINDS.map(
    (k) =>
      new THREE.MeshStandardMaterial({
        map: draw(k, font),
        roughness: 0.34,
        side: THREE.DoubleSide,
      }),
  );
  const live: { mesh: THREE.Mesh; born: number; rot: number }[] = [];
  // Je Sorte einer hinter der Wand: So ist alles geladen, bevor der erste klebt.
  for (const m of mats) {
    const spare = new THREE.Mesh(ring, m);
    spare.position.z = -0.4;
    spare.castShadow = spare.receiveShadow = true;
    spare.frustumCulled = false;
    group.add(spare);
  }
  let count = 0;
  return {
    group,
    textures: mats.map((m) => m.map!),
    add(x: number, y: number, now: number) {
      const old = live.length >= max ? live.shift() : undefined;
      const mesh = old?.mesh ?? new THREE.Mesh(ring, mats[0]);
      mesh.material = mats[count % mats.length]!;
      mesh.castShadow = mesh.receiveShadow = true;
      // Jeder liegt eine Haaresbreite über dem letzten, sonst flimmern Überlappungen.
      mesh.position.set(x, y, 0.004 + (count % 60) * 0.0004);
      mesh.renderOrder = count;
      group.add(mesh);
      live.push({ mesh, born: now, rot: Math.sin(count * 2.4) * 0.38 });
      count++;
    },
    /** true, solange noch einer in Bewegung ist. */
    update(now: number) {
      let busy = false;
      for (const s of live) {
        const t = Math.min(1, (now - s.born) / 0.42);
        if (t < 1) busy = true;
        const e = 1 - Math.pow(1 - t, 3);
        const squash = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.1 : 1;
        s.mesh.scale.set((1.5 - 0.5 * e) * squash, (1.5 - 0.5 * e) * squash, 1 + (1 - e) * 5);
        s.mesh.rotation.z = s.rot + (1 - e) * 0.7;
        s.mesh.position.z = 0.004 + (s.mesh.renderOrder % 60) * 0.0004 + (1 - e) * 0.3;
      }
      return busy;
    },
  };
}

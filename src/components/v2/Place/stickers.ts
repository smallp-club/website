import * as THREE from 'three';

/** Halbmesser in Metern. */
export const stickerSize = (phone: boolean) => (phone ? 0.115 : 0.15);
interface Sorte {
  bg: string;
  ink: string;
  /** Ohne Zeilen steht die Bildmarke darauf. */
  lines?: string[];
  marke?: string;
  /** Farbe eines dünnen Kreises innen. */
  kreis?: string;
}
const KINDS: Sorte[] = [
  { bg: '#7bdcb5', ink: '#0f2b26', lines: ['no measure,', 'no pressure.'] },
  { bg: '#1d5556', ink: '#f7f6f2', marke: '/brand/smallpclub-mark-turquoise.svg' },
  { bg: '#fdfcf8', ink: '#161616', lines: ['auch', 'ohne-glied.'], kreis: '#f08a6c' },
  { bg: '#f2c14e', ink: '#161616', lines: ['ja, wir', 'reden hier', 'über penisse.'] },
  { bg: '#1d5556', ink: '#f7f6f2', lines: ['small p', 'club'], kreis: '#7bdcb5' },
  { bg: '#f08a6c', ink: '#161616', lines: ['mit-glied.'] },
  { bg: '#fdfcf8', ink: '#1d5556', marke: '/brand/smallpclub-mark-deep.svg', kreis: '#1d5556' },
];

function draw(k: Sorte, font: string): THREE.CanvasTexture {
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
    if (k.kreis) {
      g.strokeStyle = k.kreis;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(128, 128, 104, 0, 7);
      g.stroke();
    }
    g.fillStyle = k.ink;
    g.textAlign = 'center';
    const zeilen = k.lines ?? [];
    let size = 60;
    do g.font = `700 ${--size}px ${font}`;
    while (Math.max(0, ...zeilen.map((l) => g.measureText(l).width)) > (k.kreis ? 164 : 178));
    zeilen.forEach((l, i) =>
      g.fillText(l, 128, 128 + size * (i - (zeilen.length - 1) / 2) * 1.02 + size * 0.32),
    );
  }
  const t = new THREE.CanvasTexture(c);
  if (k.marke) {
    const img = new Image(162, 147);
    img.onload = () => {
      g?.drawImage(img, 128 - 62, 128 - 56, 124, 112.5);
      t.needsUpdate = true;
    };
    img.src = k.marke;
  }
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
  /** `lage`: Abstand zur Wand. `platt`: ab wann ein neuer Sticker darüber ihn andrückt. */
  const live: { mesh: THREE.Mesh; born: number; rot: number; lage: number; platt?: number }[] = [];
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
      // Wer überklebt wird, verliert seine lose Kante. Sonst sticht sie durch den neuen.
      let lage = 0.004;
      for (const s of live) {
        if (Math.hypot(s.mesh.position.x - x, s.mesh.position.y - y) > R * 2) continue;
        s.platt ??= now;
        lage = Math.max(lage, s.lage + 0.004);
      }
      mesh.position.set(x, y, lage);
      mesh.renderOrder = count;
      group.add(mesh);
      live.push({ mesh, born: now, rot: Math.sin(count * 2.4) * 0.38, lage });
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
        const an = s.platt === undefined ? 0 : Math.min(1, Math.max(0, (now - s.platt) / 0.34));
        const hoch = (1 + (1 - e) * 5) * (1 - an * 0.92);
        s.mesh.scale.set((1.5 - 0.5 * e) * squash, (1.5 - 0.5 * e) * squash, hoch);
        s.mesh.rotation.z = s.rot + (1 - e) * 0.7;
        s.mesh.position.z = s.lage + (1 - e) * 0.3;
      }
      return busy;
    },
  };
}

import * as THREE from 'three';

interface Mark {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  r: number;
  at: number;
}
/**
 * Fläche, auf der man mit dem Finger malt: Dampf auf Kacheln, Kreide auf der Tafel.
 * Striche sind eine Liste, nichts davon verlässt den Browser. Nach `hold` Sekunden
 * verschwinden sie in `fade` Sekunden.
 */
export function makeSteam(w: number, h: number, { hold = 3.5, fade = 4, width = 640 } = {}) {
  const k = Math.min(1, width / w);
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  const map = new THREE.CanvasTexture(c);
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  let marks: Mark[] = [];
  let dirty = true;
  return {
    map,
    wipe(x0: number, y0: number, x1: number, y1: number, now: number, r = 15) {
      if (marks.length > 700) marks = marks.slice(-600);
      marks.push({ x0, y0, x1, y1, r, at: now });
      dirty = true;
    },
    update(now: number) {
      if (!dirty || !g) return false;
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.lineCap = 'round';
      marks = marks.filter((m) => now - m.at < hold + fade);
      for (const m of marks) {
        if (m.at > now) continue;
        const a = 1 - Math.max(0, now - m.at - hold) / fade;
        for (const [grow, alpha] of [
          [1.35, 0.3],
          [1, 0.85],
        ] as const) {
          g.strokeStyle = `rgba(0,0,0,${a * alpha})`;
          g.lineWidth = m.r * 2 * k * grow;
          g.beginPath();
          g.moveTo(m.x0 * k, m.y0 * k);
          g.lineTo(m.x1 * k + 0.01, m.y1 * k);
          g.stroke();
        }
      }
      map.needsUpdate = true;
      dirty = marks.length > 0;
      return dirty;
    },
  };
}

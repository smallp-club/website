import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Farben der Marke für Dinge im Raum. */
export const FARBE = {
  mint: 0x7bdcb5,
  petrol: 0x1d5556,
  weiss: 0xfdfcf8,
  koralle: 0xf08a6c,
  gelb: 0xf2c14e,
  schwarz: 0x161616,
} as const;

export const lack = (color: THREE.ColorRepresentation, roughness = 0.35) =>
  new THREE.MeshStandardMaterial({ color, roughness });
export const metall = (color: THREE.ColorRepresentation = 0xe4e7e7, roughness = 0.32) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.55 });

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export const box = (w: number, h: number, d: number, r: number, mat: THREE.Material) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat);

/** Drehkörper. Punkte als [Radius, Abstand von der Wand], zeigt zur Kamera. */
export function drehen(profile: [number, number][], mat: THREE.Material, seg = 32) {
  // Außen ist, wo die Punkte zur Kamera hin laufen.
  if (profile[0]![1] > profile[profile.length - 1]![1]) profile = [...profile].reverse();
  const geo = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    seg,
  );
  geo.rotateX(Math.PI / 2);
  return mesh(geo, mat);
}

/** Gedrucktes: malt auf eine Leinwand und macht daraus eine Farbtextur. */
export function druck(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) paint(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Schreibt so groß, dass es in die Breite passt, und gibt die Schriftgröße zurück. */
export function satz(
  g: CanvasRenderingContext2D,
  font: string,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
) {
  let s = size + 1;
  do g.font = `700 ${--s}px ${font}`;
  while (s > 8 && g.measureText(text).width > width);
  g.fillText(text, x, y + s * 0.34);
  return s;
}

const Z = new THREE.Vector3(0, 0, 1);

/** Schnur zwischen zwei Punkten, die durchhängen kann. */
export function schnur(r: number, mat: THREE.Material, seg = 28) {
  const round = 7;
  const geo = new THREE.CylinderGeometry(1, 1, 1, round, seg, true);
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const m = mesh(geo, mat);
  m.frustumCulled = false;
  const side = new THREE.Vector3();
  const at = new THREE.Vector3();
  const dir = new THREE.Vector3();
  return {
    mesh: m,
    /** sag: Durchhang in Metern, sway: seitlicher Ausschlag nach vorn. */
    set(a: THREE.Vector3, b: THREE.Vector3, sag = 0, sway = 0) {
      dir.subVectors(b, a).normalize();
      side.crossVectors(dir, Z).normalize();
      for (let i = 0; i <= seg; i++) {
        const t = i / seg;
        const bow = 4 * t * (1 - t);
        at.lerpVectors(a, b, t);
        at.y -= sag * bow;
        at.z += sway * bow;
        for (let j = 0; j <= round; j++) {
          const k = i * (round + 1) + j;
          const w = (j / round) * Math.PI * 2;
          const cs = Math.cos(w);
          const sn = Math.sin(w);
          pos.setXYZ(
            k,
            at.x + side.x * cs * r,
            at.y + side.y * cs * r,
            at.z + side.z * cs * r + sn * r,
          );
          nor.setXYZ(k, side.x * cs, side.y * cs, side.z * cs + sn);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    },
  };
}

/** Schneller Anflug, der hart aufsetzt: 0 = weit weg, 1 = sitzt. */
export const anflug = (dt: number, time: number) => {
  const t = Math.min(1, Math.max(0, 1 + dt / time));
  return t * t * t;
};

/** Kurzes Nachzittern nach dem Aufsetzen. */
export const zittern = (dt: number, size: number, speed = 60, damp = 16) =>
  dt <= 0 ? 0 : size * Math.exp(-dt * damp) * Math.sin(dt * speed);

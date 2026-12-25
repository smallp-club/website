import * as THREE from 'three';
import { lerp, smooth, span } from '../../Wall3d/stage';
import { druck, FARBE, mesh, metall, satz, zittern } from '../bau';
import { makeGround } from '../ground';
import type { Build, Halt } from '../types';

/** Klapprahmen aus vier Profilen auf Gehrung. Jedes klappt um seine Außenkante auf. */
function klapprahmen(w: number, h: number, b: number, mat: THREE.Material) {
  const group = new THREE.Group();
  const teile = [
    { len: w, x: 0, y: h / 2, rot: 0 },
    { len: h, x: w / 2, y: 0, rot: -Math.PI / 2 },
    { len: w, x: 0, y: -h / 2, rot: Math.PI },
    { len: h, x: -w / 2, y: 0, rot: Math.PI / 2 },
  ].map(({ len, x, y, rot }) => {
    const out = 0.016;
    const s = new THREE.Shape();
    // Außenkante bei y = 0, innen kürzer um die Gehrung.
    s.moveTo(-len / 2 - out, 0);
    s.lineTo(len / 2 + out, 0);
    s.lineTo(len / 2 + out - b, -b);
    s.lineTo(-len / 2 - out + b, -b);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.007,
      bevelSize: 0.0022,
      bevelThickness: 0.003,
      bevelSegments: 3,
      bevelOffset: -0.0026,
    });
    const profil = new THREE.Group();
    const scharnier = new THREE.Group();
    scharnier.add(mesh(geo, mat));
    profil.add(scharnier);
    profil.position.set(x - Math.sin(rot) * out, y + Math.cos(rot) * out, 0.011);
    profil.rotation.z = rot;
    group.add(profil);
    return scharnier;
  });
  return {
    group,
    /** offen: 0 zu, 1 aufgeklappt. */
    klappe(i: number, offen: number) {
      teile[i]!.rotation.x = -offen * 1.9;
    },
  };
}

const PLATZ = ['platz für euch.', 'beratung?', 'bildung?', 'eure gruppe?'];
const FLAECHE = ['#fdfcf8', '#7bdcb5', '#f7dc7c', '#f7b39d'];

/** Helle Galeriewand. Ein Rahmen hängt, einer ist noch frei. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'putz', {
    tint: 0xf4f2ec,
    tile: new THREE.Vector2(1.7, 1.7),
    bump: 0.8,
  });
  const p = c.hang({ ...ground, press: 0, contact: 0.7 });
  const alu = metall(0xe2e5e5, 0.3);
  const B = c.phone ? 0.036 : 0.046;
  const um = klapprahmen(p.w, p.h, B, alu);
  p.g.add(um.group);
  // Das Blatt liegt schon, die vier Leisten klappen drumherum zu.
  const zu = [0.85, 1.1, 1.35, 1.6];
  p.u.uFront.value = p.h + 0.4;
  const halt: Halt = {
    done: 2,
    update(t) {
      zu.forEach((at, i) => {
        const auf = smooth(span(t, 0, 0.45));
        const e = span(t, at - 0.24, at);
        um.klappe(i, auf * (1 - e * e) + Math.abs(zittern(t - at, 0.07, 44, 14)));
      });
    },
  };

  // Der freie Platz
  const { spot } = c;
  const h = Math.min(spot.h * 0.86, spot.w * 1.25, 0.86);
  const w = h * 0.74;
  const frei = new THREE.Group();
  frei.position.set(spot.x, spot.y, 0);
  frei.rotation.z = 0.012;
  const blaetter = PLATZ.map((text, i) =>
    c.keep(
      druck(444, 600, (g) => {
        g.fillStyle = FLAECHE[i]!;
        g.fillRect(0, 0, 444, 600);
        g.fillStyle = '#161616';
        g.textAlign = 'center';
        satz(g, c.font, text, 222, 292, 272, 74);
        g.setLineDash([14, 12]);
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(22,22,22,.4)';
        g.strokeRect(62, 62, 320, 476);
      }),
    ),
  );
  const blattMat = new THREE.MeshStandardMaterial({ map: blaetter[0]!, roughness: 0.8 });
  const blatt = mesh(new THREE.PlaneGeometry(w, h), blattMat);
  blatt.position.z = 0.004;
  const rueck = mesh(
    new THREE.PlaneGeometry(w + 0.03, h + 0.03),
    new THREE.MeshStandardMaterial({ color: FARBE.petrol, roughness: 0.6 }),
  );
  rueck.position.z = 0.002;
  const rahmen = klapprahmen(w, h, B, alu);
  frei.add(rueck, blatt, rahmen.group);
  c.scene.add(frei);
  let at = -9;
  let n = 0;
  let shown = 0;
  const klick = (now: number) => {
    // Läuft es noch, zählt der nächste Klick nicht doppelt.
    if (now - at < 1.1) return;
    at = now;
    n = (n + 1) % PLATZ.length;
  };
  return {
    halt,
    light: { env: 0.62, sun: 2.9, gobo: 'fenster' },
    touch: (_x, _y, now) => klick(now),
    invite: (_x, _y, now) => klick(now),
    update(t) {
      const e = t - at;
      if (at < 0 || e > 1.9) return false;
      for (let i = 0; i < 4; i++) {
        const auf = smooth(span(e, i * 0.05, 0.25 + i * 0.05));
        const z = span(e, 0.75 + i * 0.13, 0.93 + i * 0.13);
        rahmen.klappe(i, auf * (1 - z * z) + Math.abs(zittern(e - 0.93 - i * 0.13, 0.07, 44, 14)));
      }
      // Altes Blatt raus, neues rein.
      const raus = smooth(span(e, 0.26, 0.5));
      const rein = smooth(span(e, 0.5, 0.76));
      if (e > 0.5 && shown !== n) {
        shown = n;
        blattMat.map = blaetter[n]!;
      }
      blatt.position.z = 0.004 + Math.sin((raus - rein) * Math.PI * 0.5) * 0.16;
      blatt.rotation.y = (raus - rein) * 1.5 * (e > 0.5 ? -1 : 1);
      return true;
    },
  };
};

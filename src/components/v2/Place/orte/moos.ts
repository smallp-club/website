import * as THREE from 'three';
import { lack, mesh } from '../bau';

/** Kleiner Zufall mit Gedächtnis: Dasselbe Büschel sieht immer gleich aus. */
const wuerfel = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const TIEF = new THREE.Color(0x2c4a1f);
const HALM = [0x4f7a30, 0x6a9034, 0x7f9f38, 0x3f7040].map((f) => new THREE.Color(f));
const SPITZE = [0xa6c64f, 0xc6d65f, 0xd2d768, 0x86b860].map((f) => new THREE.Color(f));

interface Kissen {
  r: number;
  /** Höhe im Verhältnis zum Halbmesser. */
  hoch: number;
  /** Wie dicht die Triebe stehen, 1 deckt die Fläche. Zum Rand hin wird es bei `licht` lichter. */
  dicht: number;
  licht?: boolean;
  /** Welcher Grünton hier vorherrscht. */
  ton: number;
}

/** Ein Mooskissen: dunkler Kern, darauf Hunderte kleine Triebe aus je vier Blättchen. */
function kissen({ r, hoch, dicht, licht, ton }: Kissen, saat: number) {
  const z = wuerfel(saat);
  const w = [z() * 7, z() * 7, z() * 7, z() * 7] as const;
  /** Umriss: nie rund. */
  const umriss = (t: number) =>
    r *
    (1 +
      0.13 * Math.sin(2 * t + w[0]) +
      0.1 * Math.sin(3 * t + w[1]) +
      0.05 * Math.sin(7 * t + w[2]));
  const buckel = (x: number, y: number) =>
    Math.sin((x / r) * 4.6 + w[1]) * Math.sin((y / r) * 4.2 + w[3]);
  const hoehe = (q: number, x: number, y: number) =>
    r * hoch * (Math.pow(Math.max(0, 1 - Math.pow(q, 2.3)), 0.62) + buckel(x, y) * 0.16 * (1 - q));

  const ort: number[] = [];
  const senk: number[] = [];
  const farbe: number[] = [];
  const ecken: number[] = [];
  const f = new THREE.Color();
  const punkt = (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => {
    ort.push(p.x, p.y, p.z);
    senk.push(n.x, n.y, n.z);
    farbe.push(c.r, c.g, c.b);
    return ort.length / 3 - 1;
  };
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  /** Punkt auf dem Kissen und wohin es dort zeigt. */
  const setze = (q: number, t: number) => {
    const u = umriss(t) * q;
    p.set(Math.cos(t) * u, Math.sin(t) * u, 0);
    p.z = hoehe(q, p.x, p.y);
    n.set((p.x / r) * 0.95, (p.y / r) * 0.95, Math.sqrt(Math.max(0, 1 - q * q)) + 0.22).normalize();
  };

  // Der Kern, damit nirgends Beton durchscheint.
  if (!licht) {
    const [ringe, seg] = [5, 20];
    for (let i = 0; i <= ringe; i++)
      for (let j = 0; j <= seg; j++) {
        setze((i / ringe) * 0.95, (j / seg) * Math.PI * 2);
        p.z *= 0.92;
        punkt(p, n, TIEF);
      }
    for (let i = 0; i < ringe; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * (seg + 1) + j;
        const b = a + seg + 1;
        ecken.push(a, b, b + 1, a, b + 1, a + 1);
      }
  }

  const triebe = Math.round(((Math.PI * r * r) / 0.0058 ** 2) * dicht);
  const v = () => new THREE.Vector3();
  const [d, seite, quer, halb, spitze, blatt] = [v(), v(), v(), v(), v(), v()] as const;
  for (let i = 0; i < triebe; i++) {
    // Gleichmäßig wie Kerne in der Sonnenblume, dann verrückt: keine Lücken, keine Reihen.
    const q = licht ? 0.3 + 0.7 * z() : Math.min(1, Math.sqrt((i + z()) / triebe));
    setze(q, licht ? z() * Math.PI * 2 : i * 2.39996 + z() * 0.5);
    const hell = 0.5 + 0.5 * buckel(p.x, p.y);
    const art = z() < 0.72 ? ton : Math.floor(z() * HALM.length);
    const lang = (0.0098 + z() * 0.0062) * (licht ? 0.85 : 1);
    // Moos wächst von der Wand weg und ein wenig zum Licht.
    d.copy(n)
      .add(quer.set(z() - 0.5, z() - 0.34, z() - 0.5).multiplyScalar(0.5))
      .normalize();
    seite.set(-d.y, d.x, 0.001).normalize();
    quer.crossVectors(d, seite);
    const dreh = z() * 7;
    for (let k = 0; k < 4; k++) {
      const a = dreh + (k * Math.PI) / 2 + z() * 0.5;
      blatt.copy(seite).multiplyScalar(Math.cos(a)).addScaledVector(quer, Math.sin(a));
      spitze
        .copy(p)
        .addScaledVector(d, lang * 0.8)
        .addScaledVector(blatt, lang * (0.5 + z() * 0.3));
      halb.crossVectors(d, blatt).multiplyScalar(0.0014 + z() * 0.0009);
      f.copy(TIEF).lerp(HALM[art]!, 0.55 + hell * 0.3);
      const e = punkt(blatt.copy(p).add(halb), n, f);
      punkt(blatt.copy(p).sub(halb), n, f);
      f.copy(HALM[art]!).lerp(SPITZE[art]!, 0.25 + hell * 0.6 + z() * 0.25);
      punkt(spitze, n, f);
      // Von beiden Seiten sichtbar, aber mit derselben Helligkeit.
      ecken.push(e, e + 1, e + 2, e, e + 2, e + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(senk, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  geo.setIndex(ecken);
  return geo;
}

/** Sporenkapsel auf ihrem Stiel, wie sie aus echtem Moos ragt. */
function kapsel(hoch: number, neigt: number) {
  const o = new THREE.Group();
  const bogen = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(),
    new THREE.Vector3(neigt * 0.2, hoch * 0.5, hoch * 0.5),
    new THREE.Vector3(neigt, hoch * 0.92, hoch * 0.62),
  );
  o.add(mesh(new THREE.TubeGeometry(bogen, 8, 0.0011, 5), lack(0x9a4f2c, 0.7)));
  const k = mesh(new THREE.SphereGeometry(1, 10, 8), lack(0xb8793a, 0.55));
  k.scale.set(0.0036, 0.0066, 0.0036);
  k.position.copy(bogen.getPoint(1));
  k.rotation.z = -neigt * 14;
  o.add(k);
  o.name = 'kapsel';
  return o;
}

export interface Bueschel {
  o: THREE.Object3D;
  /** Halbmesser in Metern. */
  r: number;
}

/** Sechs Büschel, jedes aus mehreren Kissen. Gedreht und nebeneinander wächst daraus eine Mooswand. */
export function macheMoos(phone: boolean): Bueschel[] {
  const gross = phone ? 0.9 : 1.25;
  const voll = phone ? 0.75 : 0.9;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  // Zwei große, zwei kleine, ein Anflug für den Rand: Mehr verschiedene Kissen braucht es nicht.
  const form = (
    [
      { r: 0.074, hoch: 0.56, dicht: 1, ton: 0 },
      { r: 0.062, hoch: 0.7, dicht: 1, ton: 1 },
      { r: 0.044, hoch: 0.74, dicht: 1, ton: 2 },
      { r: 0.033, hoch: 0.62, dicht: 1, ton: 3 },
      { r: 0.118, hoch: 0.05, dicht: 0.13, licht: true, ton: 0 },
    ] satisfies Kissen[]
  ).map((k, i) => kissen({ ...k, dicht: k.dicht * voll }, 11 + i * 13));
  /** Welches Kissen wo sitzt: Form, x, y, Größe, Drehung. */
  const plan: [number, number, number, number, number][][] = [
    [
      [4, 0, 0, 1, 0],
      [0, 0, 0, 1, 0.4],
      [2, 0.074, -0.03, 1, 1.1],
      [3, -0.066, -0.042, 1, 2],
    ],
    [
      [4, 0.01, -0.01, 0.95, 2],
      [1, -0.012, 0.012, 1.05, 2.2],
      [0, 0.05, -0.034, 0.8, 0.2],
      [3, -0.055, -0.05, 1.1, 0],
    ],
    [
      [4, 0, 0.01, 0.9, 4],
      [2, -0.028, 0.03, 1.15, 0.7],
      [1, 0.03, -0.012, 0.92, 3.3],
      [3, -0.036, -0.036, 1.1, 1.4],
    ],
    [
      [4, 0, 0, 1.08, 1.2],
      [0, 0.012, 0.018, 1.08, 3.6],
      [1, -0.062, -0.03, 0.8, 5],
      [2, 0.05, -0.062, 0.9, 2.6],
    ],
    [
      [4, 0, 0, 0.8, 5],
      [1, 0, 0.006, 0.88, 4.4],
      [3, 0.056, 0.018, 1.15, 2.9],
      [3, -0.03, -0.052, 0.95, 5.2],
    ],
    [
      [4, 0, -0.02, 0.9, 3],
      [2, 0.004, 0.046, 1, 5.8],
      [0, -0.004, -0.02, 0.82, 1.9],
      [2, 0.056, -0.05, 0.8, 4],
    ],
  ];
  /** Wo Kapseln herausragen: Büschel, x, y, Höhe, Neigung. */
  const sporen: Record<number, [number, number, number, number][]> = {
    1: [
      [-0.014, 0.03, 0.05, -0.008],
      [0.004, 0.034, 0.062, 0.006],
      [0.018, 0.022, 0.044, 0.012],
    ],
    3: [
      [0.03, 0.036, 0.052, 0.01],
      [0.012, 0.044, 0.064, -0.004],
    ],
    4: [
      [-0.006, 0.024, 0.054, -0.01],
      [0.01, 0.026, 0.046, 0.009],
      [0.022, 0.014, 0.058, 0.014],
    ],
  };
  return plan.map((teile, nr) => {
    const o = new THREE.Group();
    for (const [f, x, y, s, w] of teile) {
      const k = mesh(form[f]!, mat);
      k.name = 'kissen';
      k.position.set(x, y, 0);
      k.rotation.z = w;
      k.userData.s = s;
      o.add(k);
    }
    for (const [x, y, h, neigt] of sporen[nr] ?? []) {
      const k = kapsel(h, neigt);
      k.position.set(x, y, 0.034);
      o.add(k);
    }
    o.scale.setScalar(gross);
    return { o, r: 0.1 * gross };
  });
}

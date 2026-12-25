import * as THREE from 'three';
import type { Brush } from '../Wall3d/brush';
import { lerp, smooth, span } from '../Wall3d/stage';
import type { Blatt, View } from './view';

export { PX } from '../Wall3d/stage';

/**
 * Was man mit Papier macht: anlegen, abrollen, ankleistern, abziehen,
 * abreißen. Jede Seite benutzt dieselben Griffe, damit sich alles gleich anfühlt.
 */

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Hängt still an der Wand. */
export function flat(b: Blatt) {
  b.g.position.copy(b.home);
  b.g.rotation.set(0, 0, b.angle);
  b.u.uPeel.value.set(0, -1, 99, 0.06);
  b.u.uSplit.value = 99;
  b.u.uFresh.value = 0;
  b.u.uFront.value = b.h * 2;
  b.u.uTilt.value = 0;
  b.u.uFlutter.value = 0;
  b.u.uAway.value = 0;
  b.u.uOver.value = 0;
  b.fade(1);
}

/** Der Bogen kommt aus der Luft und legt sich an. p von 0 bis 1. */
export function settle(b: Blatt, p: number) {
  const far = 1 - easeOut(p);
  b.g.position.set(b.home.x, b.home.y + far * 0.03, b.home.z + far * 0.13);
  b.g.rotation.set(far * -0.1, far * 0.05, b.angle + far * 0.012);
  b.u.uAway.value = far * 0.13;
  // Zuerst fasst die Oberkante, unten schwingt es nach.
  b.u.uPeel.value.set(0, -1, lerp(-b.h * 0.5, b.h * 0.62, smooth(span(p, 0.1, 1))), 0.9);
  b.u.uTurn.value = 0.42 * (1 - p);
  b.u.uFresh.value = 1 - p * 0.8;
}

const ROLL = 0.036;

/**
 * Der Bogen kommt als Rolle, wird oben angesetzt und unter dem Quast nach unten
 * abgerollt. p von 0 bis 1. Mit Stiel, wenn das Bild groß genug für ihn ist.
 */
export function unroll(v: Pick<View, 'scene' | 'H'>, b: Blatt, p: number, brush?: Brush, pole = false) {
  const come = easeOut(span(p, 0, 0.16));
  const on = easeInOut(span(p, 0.1, 0.9)) * 0.35 + span(p, 0.1, 0.9) * 0.65;
  const dry = span(p, 0.8, 1);
  const { w, h, u } = b;
  b.fade(p <= 0 ? 0 : smooth(span(p, 0, 0.09)));
  b.g.position.set(b.home.x, b.home.y + (1 - come) * 0.09, b.home.z + (1 - come) * 0.2);
  b.g.rotation.set(0, 0, b.angle);
  u.uAway.value = (1 - come) * 0.2;
  // Klebefront von oben, darunter wartet der Rest als Rolle.
  const front = lerp(-0.012, h + 0.1, on);
  u.uPeel.value.set(0, -1, front - h / 2, ROLL + 0.006 * (1 - on));
  u.uTurn.value = 60;
  u.uFront.value = h * 2;
  u.uFresh.value = 0;
  const n = Math.max(3, Math.round(h / 0.24));
  const a = on * Math.PI * n - Math.PI / 2;
  const dir = Math.cos(a);
  // Nass wird Papier nur unter dem Quast. Ohne ihn sieht es sofort so aus, wie es bleibt.
  u.uWet.value.set(front - 0.05, 0, brush ? 1 - smooth(dry) : 0);
  // Der Quast ist nur einmal da. Wer ihn gerade nicht hat, klebt ohne weiter.
  if (!brush || brush.group.parent !== v.scene) return;

  const k = Math.min(pole ? 1.1 : 0.72, w / (pole ? 1.9 : 1.6));
  const work = smooth(span(p, 0.08, 0.17)) * (1 - smooth(span(p, 0.88, 0.97)));
  const x = Math.sin(a) * (w / 2 - 0.2 * k);
  const y = Math.max(-h / 2 + 0.07 * k, h / 2 - front + 0.13 * k);
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const off = 1 - work;
  brush.group.scale.setScalar(k);
  brush.group.position.set(
    b.home.x + x * c - y * s + off * 0.1,
    b.home.y + x * s + y * c - off * (pole ? 0.5 : 0.12),
    b.home.z + lerp(pole ? 0.5 : 0.22, 0.03, work),
  );
  brush.group.rotation.z = b.angle;
  const pull = dir * work;
  brush.head.rotation.set((pole ? -0.12 : -0.5) + 0.05 * work, pull * 0.1, -pull * 0.12);
  brush.drag.set(-pull * 0.04, 0.02 * work);
  brush.press.value = work;
  if (pole) brush.aim((0.35 * x + w * 0.12 - x) / k, (-v.H * 0.5 - 1.1 - y) / k, 1.15 / k);
  showBrush(brush, work <= 0 ? 0 : smooth(span(work, 0, 0.55)), pole);
}

function showBrush(brush: Brush, a: number, pole: boolean) {
  brush.onPole(pole);
  brush.group.visible = a > 0.01;
  brush.group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const m = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (!m) return;
    // Was noch nicht zu sehen ist, wirft auch keinen Schatten.
    mesh.userData.wirft ??= mesh.castShadow;
    mesh.castShadow = mesh.userData.wirft && a > 0.7;
    if (m.colorWrite === false) return;
    if (!m.transparent) m.transparent = true;
    m.opacity = a;
  });
}

export interface Klatsch {
  /** Aus welcher Richtung die Hand kommt. */
  side: 1 | -1;
  /** Wo es zuerst trifft, als Anteil der Breite von der Mitte aus. */
  at: number;
}

/**
 * Ein Streifen wird draufgeklatscht: Zwei Hände halten ihn an den Enden, er
 * wird schneller, trifft mit dem Bauch zuerst und klebt von dort nach außen.
 * Die Enden federn einmal nach, die Luft darunter wird ausgestrichen. p von 0 bis 1.
 */
export function slap(b: Blatt, p: number, { side, at }: Klatsch) {
  const { w, u } = b;
  const go = span(p, 0, 0.26);
  // Der Schwung nimmt zu, bis es trifft.
  const far = 1 - go * go * (0.35 + 0.65 * go);
  const on = easeOut(span(p, 0.25, 0.62));
  const mid = at * w;
  const reach = w * 0.5 + Math.abs(mid) + 0.03;
  const spring = Math.sin(Math.PI * span(p, 0.56, 0.84)) * w * 0.07;
  const front = Math.max(0.012, reach * on - spring);
  b.fade(p <= 0 ? 0 : lerp(0.5, 1, span(p, 0, 0.06)));
  b.g.position.set(b.home.x + side * far * 0.1, b.home.y + far * 0.07, b.home.z + far * 0.26);
  b.g.rotation.set(far * -0.16, side * far * 0.1, b.angle - side * far * 0.11);
  u.uAway.value = far * 0.26;
  u.uFront.value = b.h * 2;
  u.uFlutter.value = 0;
  u.uOver.value = 0;
  u.uSplit.value = mid;
  u.uPeel.value.set(1, 0, front, 0.16);
  // So weit stehen die Enden ab, wie Hände sie halten. Beim Nachfedern nur noch ein Hauch.
  const loose = Math.max(0.05, reach - front);
  u.uTurn.value = Math.min(0.7, Math.asin(Math.min(0.64, lerp(0.17, 0.05, on) / loose)));
  u.uFresh.value = 1.1 * smooth(span(p, 0.2, 0.3)) * (1 - easeInOut(span(p, 0.4, 0.96)));
}

/** Falz schräg über den Bogen, von einer Ecke aus. `loose` ist die lose Länge in Metern. Gibt die ganze Länge zurück. */
function fold(b: Blatt, side: 1 | -1, up: 1 | -1, loose: number, wide = 0) {
  const { w, h, u } = b;
  // Von oben klappt der Bogen fast gerade herunter, unten zieht man ihn schräg.
  const slant = w * (up > 0 ? 0.16 : 0.75);
  const len = Math.hypot(slant, h);
  const dx = (side * slant) / len;
  const dy = (up * h) / len;
  const most = Math.abs(dx) * w * 0.5 + Math.abs(dy) * h * 0.5;
  u.uPeel.value.set(dx, dy, most - loose, 0.028 + Math.min(0.05, loose * 0.16) + wide);
  u.uTurn.value = 1.5 + Math.min(0.85, loose * 2);
  u.uFlutter.value = Math.min(1, loose * 3);
  // Nur der gelöste Teil liegt über den Nachbarn. Was klebt, bleibt, wo es ist.
  u.uOver.value = 0.018;
  u.uTear.value.set(dx, dy, most - loose);
  return most * 2;
}

/** So lang ist der Bogen schräg gemessen. Mehr als das kann sich nicht lösen. */
export const span45 = (b: Blatt) => {
  const len = Math.hypot(b.w * 0.75, b.h);
  return (b.w * 0.75 * b.w + b.h * b.h) / len;
};

/** Ziehen an einer unteren Ecke: Der Bogen löst sich so weit, wie man zieht. */
export function tug(b: Blatt, side: 1 | -1, loose: number) {
  fold(b, side, -1, loose);
}

export interface Fall {
  side: 1 | -1;
  /** Wo es sich zuerst löst. Oben klappt der Bogen vornüber, unten wird er abgerissen. */
  von: 'oben' | 'unten';
  /** So weit fällt er, in Metern. */
  floor: number;
  /** Schon gelöste Länge, wenn vorher jemand gezogen hat. */
  from?: number;
}

/** Löst den Bogen und lässt ihn fallen. p von 0 bis 1. */
export function strip(b: Blatt, p: number, { side, von, floor, from = 0 }: Fall) {
  const oben = von === 'oben';
  const go = span(p, 0, 0.5);
  // Abreißen fängt sofort an und wird schneller, wie ein Ruck mit der Hand.
  const pull = oben ? easeInOut(go) * 0.5 + go * 0.5 : go * (0.4 + 0.6 * go);
  const drop = span(p, oben ? 0.3 : 0.46, 1);
  // Von unten reißt es bis zum letzten Zipfel ab, bevor etwas fällt.
  const full = oben ? b.h + b.w * 0.16 : span45(b);
  fold(b, side, oben ? 1 : -1, lerp(from, Math.max(from, full), pull), 0.12 * drop);
  if (!oben) b.u.uTurn.value = lerp(b.u.uTurn.value, 1.1, smooth(pull));
  b.u.uTurn.value = lerp(b.u.uTurn.value, oben ? 1.3 : 0.35, smooth(drop));
  if (drop > 0) b.u.uTear.value.z = -99;
  b.u.uAway.value = 0.1 * pull;
  const fall = drop * drop;
  b.g.position.set(
    b.home.x + side * (von === 'oben' ? 0.05 : -0.1) * drop,
    b.home.y - fall * floor,
    b.home.z + 0.24 * smooth(oben ? span(p, 0.2, 0.75) : drop),
  );
  b.g.rotation.set((von === 'oben' ? 0.35 : -0.45) * drop, side * 0.3 * drop, b.angle + side * (von === 'oben' ? -0.12 : 0.42) * fall);
  b.fade(1 - smooth(span(p, 0.86, 1)));
}

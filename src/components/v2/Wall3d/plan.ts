import type { PosterChapter } from './types';

/**
 * Scrollplan der Unterführung, bewusst ohne Three.js: Die flachen Plakate
 * blättern danach, solange 3D noch lädt, und die Kamera läuft danach.
 * Die Zahlen sind Anteile der Strecke.
 */
const READ = [1.15, 0.85, 0.85, 1.25];
const TURN = [1.9, 1.6, 1.6];
export const TOTAL = [...READ, ...TURN].reduce((a, b) => a + b, 0);
/** Ab hier geht das Licht an, und hier wieder aus. */
export const LIGHT_ON = 0.35;
export const LIGHT_OFF = TOTAL - 0.45;
export const FIRST_READ = READ[0]!;

/** Wo man auf der Strecke steht: an Plakat i (`read` 0 bis 1) oder auf dem Weg zum nächsten (`walk` 0 bis 1). */
export function locate(progress: number) {
  let rest = progress * TOTAL;
  let i = 0;
  while (i < TURN.length && rest > READ[i]! + TURN[i]!) rest -= READ[i]! + TURN[i++]!;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { i, read: clamp(rest / READ[i]!), walk: i < TURN.length ? clamp((rest - READ[i]!) / TURN[i]!) : 0 };
}

/** Das Plakat, das man an dieser Stelle liest. Auf dem Weg gilt ab der Mitte das nächste. */
export function posterAt(progress: number, chapters: readonly PosterChapter[]) {
  const { i, walk } = locate(progress);
  return Math.min(chapters.length - 1, walk > 0.5 ? i + 1 : i);
}

/** Mitte der Lesezeit an Plakat i, als Fortschritt. */
export function middle(i: number) {
  let t = READ[i]! / 2;
  for (let k = 0; k < i; k++) t += READ[k]! + TURN[k]!;
  return t / TOTAL;
}

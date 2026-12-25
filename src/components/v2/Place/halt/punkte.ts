import type * as THREE from 'three';
import { smooth, span } from '../../Wall3d/stage';
import type { Halt, Poster } from '../types';

export interface Punkt {
  /** Lage auf dem Bogen, Mitte ist null. */
  x: number;
  y: number;
  /** Sekunde, in der es sitzt. */
  at: number;
  /** So weit zieht es das Papier an die Wand. */
  r: number;
  object: THREE.Object3D;
  /** dt: Sekunden, bis es sitzt (negativ) oder seitdem. */
  move(dt: number): void;
}

/** Sekunde, in der die letzte Ecke sitzt. Die anderen halten von Anfang an. */
export const SITZT = 1.15;
const SCHON = -9;

/** Vier Ecken: oben links, oben rechts, unten rechts, unten links. Oben rechts fehlt noch der Halt. */
export const corners = (p: Poster, inset: number) =>
  [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ].map(([sx, sy], i) => ({
    sx: sx!,
    sy: sy!,
    x: sx! * (p.w / 2 - inset),
    y: sy! * (p.h / 2 - inset),
    at: i === 1 ? SITZT : SCHON,
    r: Math.min(p.w, p.h) * 0.42,
  }));

/** Die Ecke oben rechts löst sich und liegt ab `zu` wieder an. Der Titel bewegt sich dabei nicht. */
export function ecke(p: Poster, t: number, zu = SITZT) {
  const ab = smooth(span(t, 0.05, 0.6)) * (1 - smooth(span(t, zu - 0.16, zu + 0.03)));
  p.u.uCorner.value.y = Math.min(0.17, p.h * 0.32) * ab;
  return ab;
}

/**
 * Das Plakat hängt vom ersten Moment an und bleibt lesbar. Nur eine Ecke steht
 * noch ab, bis sie jemand festmacht.
 */
export function haltPunkte(p: Poster, punkte: Punkt[], rest = 0.18): Halt {
  p.g.add(...punkte.map((k) => k.object));
  const last = Math.max(...punkte.map((k) => k.at));
  punkte.forEach((k, i) => p.u.uPins.value[i]?.set(k.x, k.y, 1, k.r));
  p.u.uFront.value = p.h + 0.4;
  p.u.uBelly.value = rest;
  return {
    done: last + 0.5,
    update(t) {
      const ab = ecke(p, t, last);
      for (const k of punkte) {
        k.move(t - k.at);
        // Was andrückt, liegt auf der Ecke und geht mit ihr zur Wand.
        if (k.at === last) k.object.position.z += ab * 0.07;
      }
    },
  };
}

import type * as THREE from 'three';
import { drehen, lack } from './bau';

/** Stecknadel mit dickem Kopf. Ihr Fuß steht auf null. */
export const nadel = (color: THREE.ColorRepresentation) =>
  drehen(
    [
      [0.0001, 0.052],
      [0.0125, 0.051],
      [0.0155, 0.047],
      [0.0145, 0.042],
      [0.0085, 0.037],
      [0.0075, 0.02],
      [0.0095, 0.014],
      [0.0165, 0.01],
      [0.0172, 0.007],
      [0.015, 0.005],
      [0.001, 0.0045],
      [0.001, 0],
    ],
    lack(color, 0.22),
    24,
  );

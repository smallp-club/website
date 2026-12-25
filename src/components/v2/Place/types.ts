import type * as THREE from 'three';
import type { Sheet3D } from '../Wall3d/materials';

/** Lage und Größe in Metern, Nullpunkt ist die Mitte der Oberkante. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Poster extends Sheet3D {
  g: THREE.Group;
  /** Was von einem älteren Bogen darüber noch hängt. */
  rest?: Sheet3D;
  /** Dreht zusätzlich um einen Punkt des Bogens und rückt ihn, etwa beim Pendeln. */
  pose(rot: number, px: number, py: number, dy?: number, dz?: number, swing?: number): void;
}

export interface HangOptions {
  /** Relief des Untergrunds, das sich durchs Papier drückt, und wie stark. */
  relief: THREE.Texture;
  tile: THREE.Vector2;
  press: number;
  contact?: number;
  /** Zahl der Punkte, die den Bogen halten. Ohne Angabe klebt er ganzflächig. */
  pins?: number;
}

/** Was ein Ort vom Motor bekommt. */
export interface Ctx {
  scene: THREE.Scene;
  time: THREE.IUniform<number>;
  /** Größe des Kopfs in Metern und in CSS-Pixeln. */
  W: number;
  H: number;
  vw: number;
  vh: number;
  phone: boolean;
  /** Weniger Bewegung gewünscht: Es wird genau ein Bild gezeichnet, ohne Vormachen. */
  calm: boolean;
  /** Schrift der Plakate, für alles Gedruckte. */
  font: string;
  /** Freie Stelle neben oder unter dem Text. */
  spot: Box;
  /** Halbe Breite der Textspalte, am Handy nicht gesetzt. */
  column?: number;
  keep<X extends THREE.Texture>(t: X): X;
  load(url: string, srgb?: boolean, wrap?: THREE.Wrapping): Promise<THREE.Texture>;
  hang(opt: HangOptions): Poster;
}

/** Wie das Plakat an der Wand hält. */
export interface Halt {
  /** t: Sekunden seit Beginn. */
  update(t: number): void;
  /** Ab hier hängt es ruhig. */
  done: number;
}

/** Liegt an dieser Stelle schon Text oder das Plakat? Mitte, halbe Breite und halbe Höhe in Metern. */
export type Belegt = (x: number, y: number, hw: number, hh: number) => boolean;

export interface Room {
  halt: Halt;
  light: { env: number; sun: number; gobo?: 'laub' | 'fenster'; farbe?: number };
  /** So viel Platz braucht, was man hier ablegt, in CSS-Pixeln. Es weicht Text und Plakat aus. */
  avoid?: number;
  /** Sucht sich selbst eine freie Stelle, weil die Dinge verschieden groß sind. */
  sucht?: boolean;
  /** Tippen. x und y in Metern. */
  touch?(x: number, y: number, now: number, belegt?: Belegt): void;
  /** Ziehen. Alles in CSS-Pixeln. */
  wipe?(x0: number, y0: number, x1: number, y1: number, now: number): void;
  /** Zeiger in Metern, auch ohne Klick. */
  point?(x: number, y: number): void;
  /** Macht einmal von selbst vor, was hier geht. x und y in Metern. */
  invite(x: number, y: number, now: number, belegt?: Belegt): void;
  /** true, solange sich noch etwas bewegt. */
  update?(t: number, dt: number): boolean;
}

export type Build = (c: Ctx) => Promise<Room>;

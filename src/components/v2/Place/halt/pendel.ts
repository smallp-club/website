import { lerp, smooth, span } from '../../Wall3d/stage';
import type { Sheet3D } from '../../Wall3d/materials';

/** Gedämpftes Pendel ab Sekunde `at`. Beginnt bei null, damit nichts springt. */
export const pendel = (t: number, at: number, size: number, speed: number, damp: number) =>
  t <= at ? 0 : size * Math.exp(-(t - at) * damp) * Math.sin((t - at) * speed);

/** Oberkante gehalten, der Rest hängt frei: So bewegt sich ein Bogen, der nicht klebt. */
export function hangFree(p: Sheet3D, grip: number, belly: number) {
  const pins = p.u.uPins.value;
  pins.forEach((v, i) =>
    v.set(
      pins.length > 1 ? ((i / (pins.length - 1)) * 2 - 1) * p.w * 0.46 : 0,
      p.h / 2 - 0.02,
      grip,
      Math.max(0.16, (p.w / pins.length) * 0.75),
    ),
  );
  p.u.uFront.value = p.h + 0.4;
  p.u.uBelly.value = belly;
}

/** Abstand von der Wand, der sanft aufgeht. */
export const lift = (t: number, a: number, b: number, z: number) =>
  lerp(0, z, smooth(span(t, a, b)));

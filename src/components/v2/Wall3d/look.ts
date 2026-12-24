import * as THREE from 'three';

type AskableOrientation = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied' | 'prompt'> };

interface OrientationSensorLike extends EventTarget {
  quaternion: number[] | null;
  start(): void;
  stop(): void;
}

export const canTilt = () => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches;

/** Was der Browser schon weiß, ohne zu fragen. Safari kennt die Abfrage nicht: null. */
export async function tiltPermission(): Promise<PermissionStatus | null> {
  try {
    return await navigator.permissions.query({ name: 'gyroscope' as PermissionName });
  } catch {
    return null;
  }
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Kleines Zittern beim Lesen zählt nicht, erst echtes Drehen. */
const calm = (a: number, zone: number) => Math.sign(a) * Math.max(0, Math.abs(a) - zone);

/**
 * Umsehen: seitlich ziehen oder, nach Erlaubnis, das Handy drehen.
 * Die Lagedaten bleiben im Arbeitsspeicher dieser Seite, nichts wird gesendet.
 */
export function createLook(el: HTMLElement) {
  const out = { yaw: 0, pitch: 0 };
  const drag = { yaw: 0, pitch: 0 };
  let held: number | null = null;
  let px = 0;
  let py = 0;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('a, button')) return;
    held = e.pointerId;
    px = e.clientX;
    py = e.clientY;
  };
  const move = (e: PointerEvent) => {
    if (held !== e.pointerId) return;
    const k = 2.4 / Math.min(window.innerWidth, 900);
    drag.yaw += (e.clientX - px) * k;
    if (e.pointerType === 'mouse') drag.pitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - py) * k * 0.6, -0.4, 0.4);
    px = e.clientX;
    py = e.clientY;
  };
  const up = (e: PointerEvent) => {
    if (held === e.pointerId) held = null;
  };
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  // Handylage als Blickrichtung, bezogen auf die Haltung beim Einschalten
  let tiltOn = false;
  let base: { yaw: number; pitch: number } | null = null;
  const tilt = { yaw: 0, pitch: 0 };
  const euler = new THREE.Euler();
  const q = new THREE.Quaternion();
  const screenQ = new THREE.Quaternion();
  const back = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
  const z = new THREE.Vector3(0, 0, 1);
  const f = new THREE.Vector3();
  const rad = Math.PI / 180;
  let now: { yaw: number; pitch: number } | null = null;
  const aim = () => {
    f.set(0, 0, -1).applyQuaternion(q);
    now = { yaw: Math.atan2(-f.x, -f.z), pitch: Math.asin(THREE.MathUtils.clamp(f.y, -1, 1)) };
    base ??= { ...now };
    tilt.yaw = calm(wrap(now.yaw - base.yaw), 0.07);
    tilt.pitch = THREE.MathUtils.clamp(calm(now.pitch - base.pitch, 0.07), -0.45, 0.45);
  };
  const orient = (e: DeviceOrientationEvent) => {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    euler.set(e.beta * rad, e.alpha * rad, -e.gamma * rad, 'YXZ');
    q.setFromEuler(euler).multiply(back).multiply(screenQ.setFromAxisAngle(z, -(screen.orientation?.angle ?? 0) * rad));
    aim();
  };
  // Zweiter Weg für Android, falls das übliche Ereignis stumm bleibt.
  let sensor: OrientationSensorLike | null = null;
  const useSensor = () => {
    const Sensor = (window as unknown as { RelativeOrientationSensor?: new (o: object) => OrientationSensorLike }).RelativeOrientationSensor;
    if (!Sensor) return;
    try {
      const s = new Sensor({ frequency: 60, referenceFrame: 'screen' });
      s.addEventListener('reading', () => {
        if (!s.quaternion) return;
        q.fromArray(s.quaternion).premultiply(back);
        aim();
      });
      s.addEventListener('error', () => {});
      s.start();
      sensor = s;
    } catch {
      sensor = null;
    }
  };
  const heard = async (ms: number) => {
    for (let t = 0; t < ms && !base; t += 50) await new Promise((r) => setTimeout(r, 50));
    return base !== null;
  };

  return {
    out,
    /**
     * iOS und Chrome ab 159 geben die Lage erst nach einer Erlaubnis her, und
     * danach fragen dürfen wir nur aus einem Tipp heraus.
     * 'ask' heißt: noch nicht entschieden, der Knopf bleibt stehen.
     */
    async enableTilt(): Promise<'on' | 'ask' | 'blocked'> {
      const D = DeviceOrientationEvent as AskableOrientation;
      if (D.requestPermission) {
        const answer = await D.requestPermission().catch(() => 'denied');
        el.dataset.answer = answer;
        if (answer !== 'granted') return answer === 'denied' ? 'blocked' : 'ask';
      }
      this.disableTilt();
      tiltOn = true;
      window.addEventListener('deviceorientation', orient);
      if (await heard(1200)) return 'on';
      if (!tiltOn) return 'ask';
      window.removeEventListener('deviceorientation', orient);
      useSensor();
      if (await heard(1500)) return 'on';
      this.disableTilt();
      return 'blocked';
    },
    disableTilt() {
      tiltOn = false;
      base = now = null;
      sensor?.stop();
      sensor = null;
      window.removeEventListener('deviceorientation', orient);
      tilt.yaw = tilt.pitch = 0;
    },
    step(dt: number, scrolling: number) {
      // Wer weiterscrollt, schaut wieder nach vorn.
      if (held === null) {
        const k = Math.exp(-dt * Math.min(6, scrolling * 260));
        drag.yaw = wrap(drag.yaw) * k;
        drag.pitch *= k;
        // Die Haltung beim Weiterscrollen ist das neue Geradeaus.
        if (base && now) {
          base.yaw += wrap(now.yaw - base.yaw) * (1 - k);
          base.pitch += (now.pitch - base.pitch) * (1 - k);
          tilt.yaw *= k;
          tilt.pitch *= k;
        }
      }
      const y = out.yaw;
      const v = out.pitch;
      const e = 1 - Math.exp(-dt * 12);
      out.yaw += wrap(drag.yaw + tilt.yaw - out.yaw) * e;
      out.yaw = wrap(out.yaw);
      out.pitch += (drag.pitch + tilt.pitch - out.pitch) * e;
      // Hat sich der Blick sichtbar bewegt?
      return Math.abs(out.yaw - y) + Math.abs(out.pitch - v) > 2e-5;
    },
    dispose() {
      this.disableTilt();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    },
  };
}
export type Look = ReturnType<typeof createLook>;

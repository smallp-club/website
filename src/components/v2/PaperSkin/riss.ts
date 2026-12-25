import { random, toNumber, type Seed } from './papier';

/**
 * Risskante eines Bogens, der abgerissen wurde. HTML und 3D lesen dieselbe Linie,
 * darum springt beim Wechsel nichts. Alles in Pixeln, x zählt von der Mitte aus.
 */

/** So weit über der Unterkante des Elements läuft der Riss. */
export const RISS_UEBER = 22;
/** Bis hier ist die Linie gezeichnet, danach läuft sie gerade weiter. */
const WEIT = 390;

/** Welle mit einer Stützstelle alle `takt` Pixel, Werte zwischen 0 und 1. */
function welle(r: () => number, takt: number) {
  const mitte = Math.ceil(WEIT / takt) + 1;
  const werte = Array.from({ length: mitte * 2 + 2 }, r);
  return (x: number) => {
    const t = Math.max(-WEIT, Math.min(WEIT, x)) / takt + mitte;
    const i = Math.floor(t);
    const f = t - i;
    const s = f * f * (3 - 2 * f);
    return werte[i]! * (1 - s) + werte[i + 1]! * s;
  };
}

export function riss(seed: Seed) {
  const r = random(toNumber(seed));
  const [grob, mittel, fein, breit, faser] = [94, 27, 7, 46, 13].map((takt) => welle(r, takt));
  return {
    /** Abweichung der Risskante nach unten. */
    kante: (x: number) => (grob!(x) - 0.5) * 24 + (mittel!(x) - 0.5) * 10 + (fein!(x) - 0.5) * 4,
    /** So breit ist der helle Papierkern an dieser Stelle. */
    saum: (x: number) => 1.5 + 17 * breit!(x) * faser!(x),
  };
}

/** `--riss` beschneidet den Bogen, `--druck` seine bedruckte Seite. Dazwischen bleibt der helle Kern. */
export function rissVars(seed: Seed): React.CSSProperties {
  const { kante, saum } = riss(seed);
  const umriss = (y: (x: number) => number) => {
    const punkte: string[] = [];
    for (let x = WEIT; x >= -WEIT; x -= 6)
      punkte.push(`calc(50% + ${x}px) calc(100% + ${(y(x) - RISS_UEBER).toFixed(1)}px)`);
    return `polygon(-20px -20px,calc(100% + 20px) -20px,${punkte.join(',')})`;
  };
  return {
    '--riss': umriss(kante),
    '--druck': umriss((x) => kante(x) - saum(x)),
  } as React.CSSProperties;
}

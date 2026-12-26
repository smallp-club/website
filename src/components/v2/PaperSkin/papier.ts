/**
 * Kein Blatt gleicht dem anderen. Aus einem Startwert (Zahl oder Text) entsteht
 * immer derselbe Bogen: welches der zwölf Papiere, welcher Ausschnitt, wo sich
 * die Ecke löst, wie die Kante reißt. Server und Browser rechnen dasselbe.
 *
 * In Listen fortlaufende Zahlen geben, dann knittern Nachbarn nie gleich.
 */
export type Seed = number | string;

/** Reihenfolge so, dass aufeinanderfolgende Bögen verschieden aussehen: gekleistert, gefaltet, geknüllt. */
const ORDER = [0, 4, 8, 2, 9, 3, 7, 6, 5, 1, 10, 11] as const;

export function toNumber(seed: Seed): number {
  if (typeof seed === 'number') return seed;
  // Startwert so gewählt, dass die acht Titelplakate der Website acht verschiedene Papiere ziehen
  let h = 10;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return h >>> 0;
}

export function random(seed: number): () => number {
  let a = Math.imul(seed + 1, 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Manche Scans sind flacher. Der Ausgleich hält alle Bögen gleich kräftig geknittert. */
const GAIN = [1.03, 1.35, 1, 1.34, 1.52, 1, 1.9, 1, 1.09, 1.57, 1.02, 1.9];

/** So weit springt der Rand höchstens ein und aus, in Pixeln. Steht auch als `inset` im CSS. */
const RAND = 3;

const px = (d: number) => `${+d.toFixed(1)}px`;

/**
 * Eine Kante eines geknitterten Bogens: von Hand geschnitten, also nie ganz gerade. Wo eine
 * Falte am Rand ankommt, zieht sie ihn ein Stück ein, erst sanft, dann mit einem Knick.
 * Liefert Ort und Tiefe je Punkt. `siebtel`: wie viele Bogenbreiten die Kante lang ist.
 */
function seite(r: () => number, siebtel = 1): [string, number][] {
  const phase = r() * 6.28;
  const takt = (3 + r() * 4) * siebtel;
  const felder = 7 * siebtel;
  const falten = Array.from({ length: siebtel }, (_, k) => [
    7 * k + 1 + Math.floor(r() * 3),
    7 * k + 4 + Math.floor(r() * 2),
  ]).flat();
  const punkte: [string, number][] = [];
  for (let i = 1; i < felder; i++) {
    const t = ((i + (r() - 0.5) * 0.4) / felder) * 100;
    const welle = (0.5 + 0.5 * Math.sin((t / 100) * takt + phase)) * RAND * 0.45;
    if (!falten.includes(i)) {
      punkte.push([`${t.toFixed(1)}%`, welle]);
      continue;
    }
    // Der Knick läuft in Pixeln aus: Am kleinen Zettel ist er so sanft wie am großen Plakat.
    const tief = RAND * (0.55 + r() * 0.35);
    const vor = `min(${Math.round(10 + r() * 14)}px, ${4 / siebtel}%)`;
    const nach = `min(${Math.round(18 + r() * 20)}px, ${5 / siebtel}%)`;
    punkte.push(
      [`calc(${t.toFixed(1)}% - ${vor})`, tief * 0.6],
      [`${t.toFixed(1)}%`, tief],
      [`calc(${t.toFixed(1)}% + ${nach})`, tief * 0.45],
    );
  }
  return punkte;
}

/** Umriss eines ganzen Bogens. */
function umriss(r: () => number): string {
  const ende = (d: number) => `calc(100% - ${px(d)})`;
  const ecke = () => px(r() * 1.4);
  const eck = () => ende(r() * 1.4);
  const [oben, rechts, unten, links] = [seite(r), seite(r), seite(r), seite(r)];
  return `polygon(${[
    `${ecke()} ${ecke()}`,
    ...oben.map(([t, d]) => `${t} ${px(d)}`),
    `${eck()} ${ecke()}`,
    ...rechts.map(([t, d]) => `${ende(d)} ${t}`),
    `${eck()} ${eck()}`,
    ...unten.reverse().map(([t, d]) => `${t} ${ende(d)}`),
    `${ecke()} ${eck()}`,
    ...links.reverse().map(([t, d]) => `${px(d)} ${t}`),
  ].join(',')})`;
}

/** Der Rand des Papierbogens, auf dem eine ganze Seite gedruckt ist, quer über den Bildschirm.
 *  Gleiche Knicke wie am Plakat. Gelesen in Kante.module.css. */
export function randVars(seed: Seed): React.CSSProperties {
  const r = random(toNumber(seed));
  const punkte = seite(r, 3);
  // Von Hand angelegt, also nicht ganz im Lot.
  const schief = (r() < 0.5 ? -1 : 1) * (2 + r() * 2);
  return {
    '--bogenrand': `polygon(${[
      '0 0',
      '100% 0',
      `100% ${px(8 + schief)}`,
      ...punkte.reverse().map(([t, d], i) => {
        const lot = schief * (1 - (2 * (i + 1)) / (punkte.length + 1));
        return `${t} ${px(8 + lot + RAND / 2 - d * 1.2)}`;
      }),
      `0 ${px(8 - schief)}`,
    ].join(',')})`,
  } as React.CSSProperties;
}

/** CSS-Variablen für einen Bogen, gelesen in PaperSkin.module.css. */
export function sheetVars(seed: Seed): React.CSSProperties {
  const n = toNumber(seed);
  const r = random(n);
  const index = ORDER[n % ORDER.length]!;
  const sheet = String(index).padStart(2, '0');
  return {
    '--skin-photo': `url('/imagery/plakat/blatt-${sheet}.avif')`,
    '--skin-gain': GAIN[index],
    '--skin-x': `${Math.round(r() * 100)}%`,
    '--skin-y': `${Math.round(r() * 100)}%`,
    '--skin-zoom': (1 + r() * 0.4).toFixed(2),
    '--skin-age': (r() * 0.05).toFixed(3),
    '--lift-x': r() < 0.5 ? '0%' : '100%',
    '--lift-y': r() < 0.3 ? '0%' : '100%',
    '--skin-rand': umriss(r),
  } as React.CSSProperties;
}

/**
 * Das Motiv der Mit-glied-Karte im Hochformat 9:16: ein Plakat, darauf der Clubname auf
 * Klebestreifen und das Datum auf einem Zettel. Bild, Video und Vorschau benutzen
 * alle diese eine Fassung. Maße in Bildpunkten des fertigen Bildes.
 */

import { INSTAGRAM } from '@/lib/seo';
import { random } from '../PaperSkin/papier';

export const BREIT = 1080;
export const HOCH = 1920;

/**
 * Alle Schrift steht zwischen diesen Höhen, darunter ist nur noch Bild. Das ist Metas
 * strengste Vorgabe für Storys (14 % oben, 35 % unten, 6 % seitlich frei, eigentlich nur
 * für Anzeigen): Dort liegen Name, Antwortfeld und Knöpfe der App.
 */
const OBEN = 270;
const UNTEN = 1248;

const PAPIER = '#ece8dc';
const TINTE = '#0e0e0c';
const MINT = '#7bdcb5';
const ZETTEL = '#fbfaf6';

/** Druckschärfe: etwas feiner als das Bild, weil die Kamera zu Anfang näher dran ist. */
const FEIN = 1.25;

export interface Teil {
  art: 'plakat' | 'streifen' | 'zettel';
  druck: HTMLCanvasElement;
  /** Mitte, von oben links. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Im Uhrzeigersinn, in Grad. */
  winkel: number;
}

export interface Angaben {
  /** Ohne Namen steht dort das, was der Spruch sowieso sagt. */
  name: string | null;
  seit: string;
}

type Ctx = CanvasRenderingContext2D;

function blatt(w: number, h: number, farbe: string, male: (g: Ctx) => void) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * FEIN);
  c.height = Math.round(h * FEIN);
  const g = c.getContext('2d');
  if (g) {
    g.scale(FEIN, FEIN);
    g.fillStyle = farbe;
    g.fillRect(0, 0, w, h);
    male(g);
  }
  return c;
}

let lineal: Ctx | null = null;

function schrift(g: Ctx, familie: string, px: number) {
  g.font = `700 ${px}px ${familie}`;
  if ('letterSpacing' in g) g.letterSpacing = `${-0.025 * px}px`;
}

function breite(familie: string, px: number, text: string) {
  lineal ??= document.createElement('canvas').getContext('2d');
  if (!lineal) return text.length * px * 0.6;
  schrift(lineal, familie, px);
  return lineal.measureText(text).width;
}

const passend = (familie: string, platz: number, zeilen: string[]) =>
  (platz / Math.max(...zeilen.map((z) => breite(familie, 100, z)))) * 100;

export function setze(
  { name, seit }: Angaben,
  familie: string,
  marke: HTMLImageElement | null,
): Teil[] {
  const pw = 912;
  const ph = 1400;
  const px = BREIT / 2;
  const kante = 200;
  const py = kante + ph / 2;
  const rand = 72;
  // Ohne Namen hängt der Spruch am Bindestrich, das letzte Wort klebt darunter.
  const spruch = name ? ['mit-glied.', 'auch ohne-glied.'] : ['mit-glied.', 'auch ohne-'];
  const gross = passend(familie, pw - rand * 2, spruch);
  const zeile = gross * 0.98;
  const kopf = OBEN - kante + 10;
  const spruchOben = kopf + 92;

  const plakat = blatt(pw, ph, PAPIER, (g) => {
    if (marke) {
      // Läuft rechts unten aus dem Bild, bleibt aber unter dem Namen ganz zu erkennen.
      const m = 640;
      g.drawImage(marke, pw - 560, ph - 560, m, (m * 147) / 162);
    }
    g.fillStyle = TINTE;
    g.textBaseline = 'alphabetic';
    schrift(g, familie, gross);
    spruch.forEach((z, i) =>
      g.fillText(z, rand - gross * 0.04, spruchOben + gross * 0.76 + i * zeile),
    );
    // Kopfzeile: wo man uns findet, auf Instagram und im Netz.
    schrift(g, familie, 44);
    g.fillText(INSTAGRAM, rand, kopf + 33);
    g.textAlign = 'right';
    g.fillText('smallp.club', pw - rand, kopf + 33);
  });

  const teile: Teil[] = [
    { art: 'plakat', druck: plakat, x: px, y: py, w: pw, h: ph, winkel: -1.1 },
  ];

  // Jedes Wort des Namens bekommt seinen eigenen Streifen, damit es groß bleibt.
  const worte = name
    ? name.split('-').map((w, i, a) => (i < a.length - 1 ? `${w}-` : `${w}.`))
    : ['glied.'];
  const oben = kante + spruchOben + spruch.length * zeile + 26;
  // Darunter braucht der Zettel mit dem Datum noch seinen Platz.
  const platz = UNTEN - 118 - oben;
  const luft = 58;
  const s = Math.min(passend(familie, 1000 - luft * 2, worte), platz / worte.length / 1.32, 236);
  const sh = s * 1.4;
  const schritt = Math.min(sh * 0.94, platz / worte.length);
  const start = oben + (platz - schritt * worte.length) / 2 + schritt / 2;
  const schief = [-2.6, 1.7, -1.4];
  worte.forEach((wort, i) => {
    const sw = Math.max(breite(familie, s, wort) + luft * 2, 520);
    const druck = blatt(sw, sh, MINT, (g) => {
      g.fillStyle = TINTE;
      g.textBaseline = 'alphabetic';
      schrift(g, familie, s);
      g.fillText(wort, luft - s * 0.04, sh / 2 + s * 0.27);
    });
    // Ungerade Streifen rücken nach rechts, so weit das Bild reicht.
    const links = i % 2 ? Math.min(BREIT - 34 - sw, 170) : 36;
    teile.push({
      art: 'streifen',
      druck,
      x: links + sw / 2,
      y: start + i * schritt,
      w: sw,
      h: sh,
      winkel: schief[i % 3]!,
    });
  });

  const text = `seit ${seit.toLowerCase().replace(/\.$/, '')}.`;
  const zs = Math.min(54, passend(familie, 640, [text]));
  const zw = breite(familie, zs, text) + 84;
  const zh = zs * 2.05;
  teile.push({
    art: 'zettel',
    druck: blatt(zw, zh, ZETTEL, (g) => {
      g.fillStyle = TINTE;
      g.textBaseline = 'alphabetic';
      schrift(g, familie, zs);
      g.fillText(text, 42, zh / 2 + zs * 0.26);
    }),
    x: 64 + zw / 2,
    y: UNTEN - 6 - zh / 2,
    w: zw,
    h: zh,
    winkel: -3.2,
  });
  return teile;
}

/** Das fertige Motiv ohne 3D: sofort beim Laden da und Ersatz, wenn das Gerät kein 3D kann. */
export function flach(ziel: HTMLCanvasElement, teile: Teil[], ziegel: HTMLImageElement | null) {
  const g = ziel.getContext('2d');
  if (!g) return;
  const k = ziel.width / BREIT;
  g.setTransform(k, 0, 0, k, 0, 0);
  if (ziegel) {
    // Gleich große Ziegel wie in 3D, damit beim Wechsel nichts springt.
    const kachel = 1350;
    for (let y = HOCH / 2 - kachel * 2; y < HOCH; y += kachel)
      for (let x = BREIT / 2 - kachel; x < BREIT; x += kachel)
        g.drawImage(ziegel, x, y, kachel + 1, kachel + 1);
  }
  const licht = g.createLinearGradient(0, 0, BREIT, HOCH);
  licht.addColorStop(0, '#a37c6a');
  licht.addColorStop(1, '#6d4c3e');
  g.globalCompositeOperation = ziegel ? 'multiply' : 'source-over';
  g.fillStyle = licht;
  g.fillRect(0, 0, BREIT, HOCH);
  g.globalCompositeOperation = 'source-over';
  const r = random(9);
  for (const t of teile) {
    g.save();
    g.translate(t.x, t.y);
    g.rotate((t.winkel * Math.PI) / 180);
    g.shadowColor = 'rgba(16,10,8,.4)';
    g.shadowBlur = 20 * k;
    g.shadowOffsetX = 4 * k;
    g.shadowOffsetY = 7 * k;
    // Von Hand geschnitten: Die Kante läuft nie ganz gerade.
    const umriss = new Path2D();
    const [w, h] = [t.w / 2, t.h / 2];
    const ecken = [
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
    ] as const;
    ecken.forEach(([x, y], i) => {
      const [zx, zy] = ecken[(i + 1) % 4]!;
      const n = Math.max(3, Math.round(Math.hypot(zx - x, zy - y) / 150));
      for (let j = 0; j < n; j++) {
        const nach = 1 - (r() * 5) / Math.min(w, h);
        umriss.lineTo((x + ((zx - x) * j) / n) * nach, (y + ((zy - y) * j) / n) * nach);
      }
    });
    umriss.closePath();
    g.fillStyle = t.art === 'streifen' ? MINT : t.art === 'zettel' ? ZETTEL : PAPIER;
    g.fill(umriss);
    g.shadowColor = 'transparent';
    g.clip(umriss);
    g.drawImage(t.druck, -w, -h, t.w, t.h);
    g.restore();
  }
}

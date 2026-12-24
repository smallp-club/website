import type { PosterChapter } from './types';

/**
 * Druckt ein Kapitel auf eine Leinwand. Maße in CSS-Pixeln: Die Kamera steht
 * beim Lesen so, dass ein Leinwand-Pixel genau ein Bildschirm-Pixel ist.
 */
export interface Fonts {
  display: string;
  body: string;
  number: string;
}

const TONES = {
  paper: { bg: '#f2efe6', deep: '#1d5556' },
  act: { bg: '#7bdcb5', deep: '#0f2b26' },
  old: { bg: '#e9e2d2', deep: '#1d5556' },
} as const;
const INK = '#161616';

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function setTracking(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = value;
}

export function drawPoster(
  c: PosterChapter,
  w: number,
  h: number,
  scale: number,
  fonts: Fonts,
  photo: HTMLImageElement | null,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  const tone = TONES[c.tone];
  ctx.fillStyle = tone.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';

  const wide = w >= 820;
  const pad = wide ? Math.min(72, w * 0.06) : 24;
  const photoW = wide && photo ? Math.min(400, w * 0.36) : 0;
  const colW = w - pad * 2 - (photoW ? photoW + 48 : 0);

  // Titel so groß wie möglich, bis Titel, Text und Foto auf den Bogen passen.
  // Reicht der Platz nicht, geht zuerst das Foto, dann schrumpft der Text bis 15 px.
  const textW = Math.min(colW, 560);
  let bodySize = 17;
  let bodyLh = 0;
  let paras: string[][] = [];
  let size = 0;
  let title: string[] = [];
  let nr = 0;
  let total = 0;
  let room = !wide && photo ? 96 : 0;
  const fits = () => {
    bodyLh = wide ? 26 : Math.round(bodySize * 1.4);
    setTracking(ctx, '0px');
    ctx.font = `400 ${bodySize}px ${fonts.body}`;
    paras = c.text.map((t) => wrap(ctx, t, textW));
    const bodyH = paras.reduce((n, p) => n + p.length * bodyLh, 0) + (paras.length - 1) * 12;
    for (size = wide ? 84 : 46; size > 26; size -= 2) {
      ctx.font = `700 ${size}px ${fonts.display}`;
      setTracking(ctx, `${-0.035 * size}px`);
      title = wrap(ctx, c.title, Math.min(colW, size * 8.4));
      nr = size * 1.12;
      total = nr + 14 + title.length * size * 0.97 + (wide ? 26 : 16) + bodyH + (room ? room + 18 : 0);
      if (total <= h - pad * 2) return true;
    }
    return false;
  };
  if (!fits() && !wide) {
    room = 0;
    while (!fits() && bodySize > 15) bodySize--;
  }
  let y = pad + Math.max(0, (h - pad * 2 - total) / (wide ? 2 : 3));

  setTracking(ctx, '0px');
  ctx.fillStyle = tone.deep;
  ctx.font = `400 ${nr}px ${fonts.number}`;
  y += nr * 0.86;
  ctx.fillText(c.nr, pad, y);
  const nrW = ctx.measureText(c.nr).width;
  ctx.font = `500 ${wide ? 17 : 15}px ${fonts.display}`;
  ctx.fillText(c.eyebrow, pad + nrW + 16, y);
  y += nr * 0.14 + 14;

  ctx.fillStyle = INK;
  ctx.font = `700 ${size}px ${fonts.display}`;
  setTracking(ctx, `${-0.035 * size}px`);
  for (const line of title) {
    y += size * 0.97;
    ctx.fillText(line, pad - size * 0.04, y - size * 0.18);
  }
  setTracking(ctx, '0px');
  y += wide ? 26 : 16;

  ctx.font = `400 ${bodySize}px ${fonts.body}`;
  paras.forEach((p, i) => {
    if (i) y += 12;
    for (const line of p) {
      y += bodyLh;
      ctx.fillText(line, pad, y - bodyLh * 0.28);
    }
  });

  if (photo && (wide || room)) {
    const pw = wide ? photoW : w - pad * 2;
    const left = h - pad - (y + 18);
    const ph = wide ? pw / 1.35 : Math.min(pw * 0.62, Math.max(80, left));
    const cx = wide ? w - pad - pw / 2 : w / 2;
    const cy = wide ? h / 2 : y + 18 + ph / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((wide ? 1.6 : 0.8) * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = 16 * scale;
    ctx.shadowOffsetY = 8 * scale;
    ctx.fillStyle = '#fdfcf8';
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = 'transparent';
    const b = 8;
    const iw = pw - b * 2;
    const ih = ph - b * 2;
    const k = Math.max(iw / photo.naturalWidth, ih / photo.naturalHeight);
    const sw = iw / k;
    const sh = ih / k;
    ctx.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2, sw, sh, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
  }
  return canvas;
}

/** Der Claim aus dem Footer, wandgroß. Hängt dort, wo nur hinsieht, wer sich umdreht. */
export function drawClaim(ratio: number, fonts: Fonts): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = Math.round(1536 / ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#1d5556';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f7f6f2';
  const lines = ratio > 1.2 ? ['no measure,', 'no pressure.'] : ['no', 'measure,', 'no', 'pressure.'];
  const size = lines.length === 2 ? Math.min(248, canvas.height * 0.3) : 320;
  ctx.font = `700 ${size}px ${fonts.display}`;
  setTracking(ctx, `${-0.035 * size}px`);
  const wide = Math.max(...lines.map((l) => ctx.measureText(l).width));
  lines.forEach((l, i) => ctx.fillText(l, (canvas.width - wide) / 2, canvas.height / 2 + size * ((i - (lines.length - 1) / 2) * 0.98 + 0.3)));
  return canvas;
}

/** Namenlose Altplakate für den Rand der Wand: Farbfläche, Raster, Balken, keine lesbare Botschaft. */
export function drawScrap(kind: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const sets = [
    ['#c9a24b', '#1c1a17'],
    ['#d8d0bd', '#8f3a24'],
    ['#2c5a5b', '#e6dfcd'],
    ['#b9b2a2', '#23211e'],
    ['#a4452a', '#ead9b8'],
    ['#dcd6c6', '#1d5556'],
  ];
  const [bg, fg] = sets[kind % sets.length] ?? ['#ddd', '#222'];
  ctx.fillStyle = bg as string;
  ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = fg as string;
  if (kind % 3 === 0) {
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 30; x++) {
        const r = 5.4 * Math.max(0, 1 - Math.hypot(x - 15, y - 17) / 17);
        ctx.beginPath();
        ctx.arc(x * 13 + (y % 2) * 6.5, y * 13, r, 0, 7);
        ctx.fill();
      }
  } else if (kind % 3 === 1) {
    ctx.fillRect(28, 40, 328, 96);
    ctx.fillRect(28, 156, 210, 60);
    for (let i = 0; i < 9; i++) ctx.fillRect(28, 250 + i * 22, 300 - ((i * 53) % 90), 8);
  } else {
    ctx.beginPath();
    ctx.arc(190, 210, 138, 0, 7);
    ctx.fill();
    ctx.fillRect(28, 400, 328, 44);
  }
  return canvas;
}

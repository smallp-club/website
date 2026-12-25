function setTracking(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = value;
}

/** Der Claim aus dem Footer, wandgroß. Hängt dort, wo nur hinsieht, wer sich umdreht. */
export function drawClaim(ratio: number, font: string): HTMLCanvasElement {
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
  ctx.font = `700 ${size}px ${font}`;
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

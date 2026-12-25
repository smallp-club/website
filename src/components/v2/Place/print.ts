/** Ein Fotoabzug mit weißem Rand, schräg aufgeklebt. Der Bildausschnitt entspricht `object-fit: cover`. */
function drawAbzug(ctx: CanvasRenderingContext2D, box: DOMRect, abzug: HTMLElement, img: HTMLImageElement, scale: number) {
  const css = getComputedStyle(abzug);
  if (css.display === 'none') return;
  const angle = css.rotate === 'none' ? 0 : (parseFloat(css.rotate) * Math.PI) / 180;
  const rand = parseFloat(css.borderTopWidth);
  const weiss = css.borderTopColor;
  const own = abzug.style.rotate;
  abzug.style.rotate = 'none';
  const r = abzug.getBoundingClientRect();
  abzug.style.rotate = own;
  const w = r.width - rand * 2;
  const h = r.height - rand * 2;
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const bw = img.naturalWidth * k;
  const bh = img.naturalHeight * k;
  ctx.save();
  ctx.translate(r.left - box.left + r.width / 2, r.top - box.top + r.height / 2);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,.32)';
  ctx.shadowBlur = 16 * scale;
  ctx.shadowOffsetY = 8 * scale;
  ctx.fillStyle = weiss;
  ctx.fillRect(-r.width / 2, -r.height / 2, r.width, r.height);
  ctx.shadowColor = 'transparent';
  // Beschnitten statt mit Quellmaßen: Bei srcset meint naturalWidth nicht die Pixel der geladenen Datei.
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh);
  ctx.restore();
}

/**
 * Druckt ein Plakat aus der Seite auf eine Leinwand: jede Zeile genau dort, wo
 * der Browser sie gesetzt hat. So deckt sich das 3D-Plakat mit dem HTML davor.
 */
export function printPoster(el: HTMLElement, scale: number): HTMLCanvasElement {
  const box = el.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(box.width * scale);
  canvas.height = Math.round(box.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  const css = getComputedStyle(el);
  ctx.fillStyle = css.getPropertyValue('--poster-bg') || css.backgroundColor;
  ctx.fillRect(0, 0, box.width, box.height);
  ctx.textBaseline = 'alphabetic';

  el.querySelectorAll<HTMLElement>('[data-line]').forEach((line) => {
    const r = line.getBoundingClientRect();
    const css = getComputedStyle(line);
    const top = parseFloat(css.borderTopWidth);
    const foot = parseFloat(css.borderBottomWidth);
    ctx.fillStyle = css.borderTopColor;
    ctx.fillRect(r.left - box.left, r.top - box.top, r.width, top);
    ctx.fillStyle = css.borderBottomColor;
    ctx.fillRect(r.left - box.left, r.bottom - box.top - foot, r.width, foot);
  });
  el.querySelectorAll('img').forEach((img) => {
    if (!img.complete || !img.naturalWidth) return;
    const abzug = img.closest<HTMLElement>('[data-abzug]');
    if (abzug) return drawAbzug(ctx, box, abzug, img, scale);
    const r = img.getBoundingClientRect();
    ctx.drawImage(img, r.left - box.left, r.top - box.top, r.width, r.height);
  });

  // Der Rest eines abgerissenen Bogens ist ein eigenes Blatt und wird für sich gedruckt.
  const fremd = (n: Node) => {
    const rest = n.parentElement?.closest('[data-rest]');
    return !!rest && rest !== el;
  };
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (n) =>
    fremd(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  );
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    const parent = node.parentElement;
    if (!parent || !text.trim()) continue;
    const css = getComputedStyle(parent);
    ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    if ('letterSpacing' in ctx)
      ctx.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
    ctx.fillStyle = css.color;
    const rise = ctx.measureText('x').fontBoundingBoxAscent;
    // Text, der von oben nach unten läuft: Die Zeile steht senkrecht, ihre Oberkante zeigt nach rechts.
    const senkrecht = css.writingMode.startsWith('vertical');
    const lines: { from: number; to: number; x: number; y: number }[] = [];
    for (let i = 0; i < text.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      // Nach einer Trennung zählt der Browser den Strich zum nächsten Buchstaben, darum das letzte Feld.
      const r = Array.from(range.getClientRects()).at(-1);
      if (!r || !r.width) continue;
      const last = lines[lines.length - 1];
      const gleich = last && Math.abs(senkrecht ? last.x - r.right : last.y - r.top) < 4;
      if (gleich) last.to = i + 1;
      else lines.push({ from: i, to: i + 1, x: senkrecht ? r.right : r.left, y: r.top });
    }
    for (const l of lines) {
      // Trennt der Browser ein Wort, steht der Strich nicht im Text.
      const split = /\p{L}/u.test(text[l.to - 1] ?? '') && /[\p{L}\u00ad]/u.test(text[l.to] ?? '');
      const zeile =
        text
          .slice(l.from, l.to)
          .trimEnd()
          .replace(/\u00ad$/, '-')
          .replace(/\u00ad/g, '') + (split ? '-' : '');
      ctx.save();
      ctx.translate(l.x - box.left, l.y - box.top);
      if (senkrecht) ctx.rotate(Math.PI / 2);
      ctx.fillText(zeile, 0, rise);
      ctx.restore();
    }
  }
  return canvas;
}

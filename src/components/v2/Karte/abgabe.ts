/**
 * Bild und Video der Karte. Beides entsteht im Browser und wird nirgends hochgeladen.
 */
import { BREIT, HOCH } from './motiv';
import { DAUER } from './dauer';
import type { Szene } from './szene';

const BILDER = 30;
const MBIT = 9e6;

export const alsBild = (c: HTMLCanvasElement) =>
  new Promise<Blob>((ok, nein) =>
    c.toBlob((b) => (b ? ok(b) : nein(new Error('kein Bild'))), 'image/jpeg', 0.94),
  );

/** H.264 in MP4, weil Instagram und WhatsApp genau das annehmen. */
export async function kannVideo() {
  if (typeof VideoEncoder === 'undefined') return false;
  const { canEncodeVideo } = await import('mediabunny');
  return canEncodeVideo('avc', { width: BREIT, height: HOCH, bitrate: MBIT });
}

/** Zeichnet Bild für Bild und meldet den Fortschritt von 0 bis 1. */
export async function alsVideo(
  c: HTMLCanvasElement,
  szene: Szene,
  melde: (anteil: number) => void,
) {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output } = await import('mediabunny');
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const quelle = new CanvasSource(c, { codec: 'avc', bitrate: MBIT, keyFrameInterval: 1 });
  output.addVideoTrack(quelle, { frameRate: BILDER });
  await output.start();
  const n = Math.round(DAUER * BILDER);
  for (let i = 0; i < n; i++) {
    szene.zeichne((i / (n - 1)) * DAUER);
    await quelle.add(i / BILDER, 1 / BILDER);
    if (i % 6) continue;
    melde(i / n);
    await new Promise((ok) => setTimeout(ok));
  }
  await output.finalize();
  if (!target.buffer) throw new Error('kein Video');
  return new Blob([target.buffer], { type: 'video/mp4' });
}

/**
 * Am Handy geht das Teilen-Menü auf (sichern, Story, Status), sonst wird die Datei geladen.
 * Gibt `false` zurück, wenn das Handy vorher noch einmal einen Tipp braucht.
 */
export async function gib(blob: Blob, name: string): Promise<boolean> {
  const datei = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei] });
      return true;
    } catch (err) {
      const art = err instanceof DOMException ? err.name : '';
      if (art === 'AbortError') return true;
      if (art === 'NotAllowedError') return false;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}

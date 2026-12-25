'use client';
import { useEffect, useRef } from 'react';
import { BREIT, HOCH, flach, setze } from '@/components/v2/Karte/motiv';

/** Prüfstand für das Kartenmotiv: ?name=…&t=… */
export default function KartePruefstand() {
  const a = useRef<HTMLCanvasElement>(null);
  const b = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    void (async () => {
      const q = new URLSearchParams(location.search);
      const familie = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
      await document.fonts.load(`700 40px ${familie}`).catch(() => []);
      const marke = new Image();
      marke.src = '/brand/smallpclub-mark-deep.svg';
      await marke.decode();
      const teile = setze({ name: q.get('name'), seit: '24. juni 2026' }, familie, marke);
      if (!a.current || !b.current) return;
      a.current.width = BREIT;
      a.current.height = HOCH;
      const ziegel = new Image();
      ziegel.src = '/3d/plakatwand/brick-color.webp';
      await ziegel.decode();
      flach(a.current, teile, ziegel);
      const { baueSzene } = await import('@/components/v2/Karte/szene');
      const s = await baueSzene(b.current, teile, false);
      s.groesse(BREIT, HOCH);
      s.zeichne(6.4);
      Object.assign(window, { karte: s, bild: (t: number) => (s.zeichne(t), b.current!.toDataURL('image/jpeg', 0.85)) });
    })();
  }, []);
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <canvas ref={a} style={{ width: 405, height: 720 }} />
      <canvas ref={b} style={{ width: 405, height: 720 }} />
    </div>
  );
}

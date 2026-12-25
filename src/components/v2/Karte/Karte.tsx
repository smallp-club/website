'use client';

/**
 * Die Mit-glied-Karte für Story und Status: oben der Film, daneben Bild und Video zum
 * Mitnehmen. Vorschau und Dateien kommen aus derselben Szene.
 */

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/primitives/Button';
import { INSTAGRAM } from '@/lib/seo';
import { alsBild, alsVideo, gib, kannVideo } from './abgabe';
import { DAUER } from './dauer';
import { BREIT, HOCH, flach, setze } from './motiv';
import type { Szene } from './szene';
import styles from './Karte.module.css';

interface Props {
  titel: string;
  text: string;
  name: string;
  seit: string;
}

type Art = 'bild' | 'video';

/** Braucht das 3D länger, steht erst das flache Motiv da und der Film läuft auf Wunsch. */
const GEDULD = 1500;

async function lade(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

export function Karte({ titel, text, name, seit }: Props) {
  const feld = useRef<HTMLDivElement>(null);
  const spiel = useRef<{
    szene: Szene;
    canvas: HTMLCanvasElement;
    ab(): void;
    halt(): void;
  } | null>(null);
  const flachRef = useRef<HTMLCanvasElement>(null);
  const fertig = useRef<Partial<Record<Art, Blob>>>({});
  const [anonym, setAnonym] = useState(false);
  const [film, setFilm] = useState<'laedt' | 'da' | 'geht nicht'>('laedt');
  const [codec, setCodec] = useState(true);
  const [ruhe, setRuhe] = useState(false);
  const video = codec && film !== 'geht nicht';
  const [arbeit, setArbeit] = useState<{ art: Art; anteil: number } | null>(null);
  const [wartet, setWartet] = useState<Art | null>(null);
  const [panne, setPanne] = useState(false);

  useEffect(() => {
    void kannVideo().then(setCodec, () => setCodec(false));
  }, []);

  useEffect(() => {
    const el = feld.current;
    const still = flachRef.current;
    if (!el || !still) return;
    let weg = false;
    let frame = 0;
    const beginn = performance.now();
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    fertig.current = {};
    setWartet(null);
    setFilm('laedt');
    setRuhe(ruhig);

    const canvas = document.createElement('canvas');
    canvas.className = styles.film!;
    canvas.setAttribute('aria-hidden', 'true');

    void (async () => {
      const familie = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
      const [marke, ziegel] = await Promise.all([
        lade('/brand/smallpclub-mark-deep.svg').catch(() => null),
        lade('/3d/plakatwand/brick-color.webp').catch(() => null),
        document.fonts.load(`700 40px ${familie}`).catch(() => []),
      ]);
      if (weg) return;
      const teile = setze({ name: anonym ? null : name, seit }, familie, marke);
      still.width = BREIT;
      still.height = HOCH;
      flach(still, teile, ziegel);
      const zeige = () => (still.dataset.da = '');
      const uhr = setTimeout(zeige, Math.max(0, GEDULD - (performance.now() - beginn)));
      try {
        const { baueSzene } = await import('./szene');
        const szene = await baueSzene(canvas, teile, innerWidth < 760);
        if (weg) return szene.dispose();
        clearTimeout(uhr);
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const w = Math.round(el.clientWidth * dpr);
        const klein = () => szene.groesse(w, Math.round((w * HOCH) / BREIT));
        klein();
        const halt = () => cancelAnimationFrame(frame);
        const ab = () => {
          halt();
          klein();
          const t0 = performance.now();
          const lauf = (jetzt: number) => {
            const t = Math.min(DAUER, Math.max(0, jetzt - t0) / 1000);
            szene.zeichne(t);
            if (t < DAUER) frame = requestAnimationFrame(lauf);
          };
          lauf(t0);
        };
        spiel.current = { szene, canvas, ab, halt };
        const spaet = 'da' in still.dataset;
        szene.zeichne(spaet || ruhig ? DAUER : 0);
        el.append(canvas);
        setFilm('da');
        // Wer weniger Bewegung will, sieht das fertige Bild und startet den Film selbst.
        if (!spaet && !ruhig) ab();
      } catch {
        clearTimeout(uhr);
        zeige();
        setFilm('geht nicht');
      }
    })();
    return () => {
      weg = true;
      cancelAnimationFrame(frame);
      spiel.current?.szene.dispose();
      spiel.current = null;
      canvas.remove();
      delete still.dataset.da;
    };
  }, [name, seit, anonym]);

  async function hol(art: Art) {
    setPanne(false);
    const dateiname = art === 'bild' ? 'mit-glied-karte.jpg' : 'mit-glied-karte.mp4';
    try {
      let blob = fertig.current[art];
      if (!blob) {
        const s = spiel.current;
        setArbeit({ art, anteil: 0 });
        if (s) {
          s.halt();
          s.szene.groesse(BREIT, HOCH);
          if (art === 'video')
            blob = await alsVideo(s.canvas, s.szene, (anteil) => setArbeit({ art, anteil }));
          s.szene.zeichne(DAUER);
          if (art === 'bild') blob = await alsBild(s.canvas);
        } else if (flachRef.current) blob = await alsBild(flachRef.current);
        if (!blob) throw new Error('nichts gebaut');
        fertig.current[art] = blob;
      }
      setWartet((await gib(blob, dateiname)) ? null : art);
    } catch {
      setPanne(true);
    } finally {
      setArbeit(null);
    }
  }

  const wort = (art: Art) => {
    if (arbeit?.art === art)
      return art === 'video' ? `baut gerade, ${Math.round(arbeit.anteil * 100)} %` : 'einen moment';
    if (wartet === art) return `${art} ist fertig. jetzt teilen`;
    return `${art} speichern`;
  };

  return (
    <section className={styles.karte}>
      <h1 className={styles.titel}>{titel}</h1>
      <div className={styles.rahmen}>
        <div
          ref={feld}
          className={styles.feld}
          role="img"
          aria-label={`deine karte: mit-glied. auch ohne-glied. ${anonym ? '' : `${name}, `}seit ${seit.toLowerCase()}. oben steht ${INSTAGRAM}.`}
        >
          <canvas ref={flachRef} className={styles.flach} aria-hidden="true" />
        </div>
      </div>
      <div className={styles.seite}>
        <p className={styles.text}>{text}</p>
        <div className={styles.knoepfe}>
          <Button type="button" variant="accent" disabled={!!arbeit} onClick={() => hol('bild')}>
            {wort('bild')}
          </Button>
          {video && (
            <Button
              type="button"
              variant="ghost"
              disabled={!!arbeit || film !== 'da'}
              onClick={() => hol('video')}
            >
              {wort('video')}
            </Button>
          )}
        </div>
        <p className={styles.status} role="status">
          {panne && 'das hat nicht geklappt. versuch es noch einmal.'}
          {!panne && !video && 'dein browser kann hier kein video bauen. das bild geht.'}
        </p>
        <label className={styles.wahl}>
          <input
            type="checkbox"
            checked={anonym}
            disabled={!!arbeit}
            onChange={(e) => setAnonym(e.target.checked)}
          />
          <span>
            ohne meinen clubnamen.
            <small>
              unter dem namen stehen auch deine erschienenen berichte. wer die karte sieht, kann sie
              finden. gilt für bild und video, auf papier steht der name immer.
            </small>
          </span>
        </label>
        <p className={styles.klein}>
          passt genau in story und status. bild und video entstehen in deinem browser, wir bekommen
          davon nichts.
        </p>
        {film === 'da' && (
          <button
            type="button"
            className={styles.nochmal}
            disabled={!!arbeit}
            onClick={() => spiel.current?.ab()}
          >
            {ruhe ? 'film ansehen' : 'film nochmal ansehen'}
          </button>
        )}
      </div>
    </section>
  );
}

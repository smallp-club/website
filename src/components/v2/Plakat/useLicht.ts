import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

/** So lange darf es höchstens dunkel bleiben, gerechnet ab dem Aufruf der Seite, in Millisekunden. */
const SPAETESTENS = 7000;
/** Auf Wand, Mann und Schrift warten wir. Auf das 3D-Papier nur bis hier, es kann auch später kommen. */
const PAPIER_BIS = 3600;
/** Kürzer als das sähe die dunkle Straße aus wie ein Ladefehler, auch ab dem Aufruf. */
const MINDESTENS = 900;
const AUFSTEHEN = 420;
const AUSBLENDEN = 900;

const zusage = () => {
  let an = () => {};
  const p = new Promise<void>((r) => (an = r));
  return { p, an };
};
const nie = () => () => {};

/** Die Wand ist ein CSS-Hintergrund. Darauf warten kann man nur mit demselben Bild als `Image`. */
function wandfoto(root: Element | null) {
  const wand = root?.querySelector('[data-wand]');
  const url = wand && getComputedStyle(wand).backgroundImage.match(/url\("(.+?)"\)/)?.[1];
  if (!url) return null;
  const bild = new Image();
  bild.src = url;
  return bild;
}

/** Noch ganz dunkel? Kam das JavaScript zu spät, hat das CSS das Licht schon selbst angemacht. */
const dunkelNoch = (ebene: Element) => {
  const s = getComputedStyle(ebene);
  return s.display !== 'none' && s.opacity === '1';
};

/**
 * Licht an: Wer die Startseite öffnet, liest sofort Überschrift und Knöpfe. Die
 * Straße dahinter bleibt dunkel, bis Schrift, Wand, Mann und Papier da sind. Dann
 * geht einmal das Licht an und alles steht fertig da. Die Bildmarke zeigt, wie
 * weit es ist: Sie steht mit jedem geladenen Teil ein Stück mehr auf.
 *
 * Dunkel ist es nur, wenn die Seite frisch vom Server kommt. Beim Wechsel
 * innerhalb der Website, ohne JavaScript und bei weniger Bewegung gibt es das
 * nicht (die beiden letzten regelt das CSS an `[data-dunkel]`).
 */
export function useLicht(root: RefObject<HTMLElement | null>) {
  const frisch = useSyncExternalStore(
    nie,
    () => false,
    () => true,
  );
  const [dunkel, setDunkel] = useState(frisch);
  const [steht, setSteht] = useState(0);
  const [an, setAn] = useState(false);
  const papier = useRef<ReturnType<typeof zusage> | null>(null);
  const hell = useRef<ReturnType<typeof zusage> | null>(null);
  const tipp = useRef<ReturnType<typeof zusage> | null>(null);
  const bilder = useRef<Promise<unknown>[] | null>(null);
  papier.current ??= zusage();
  hell.current ??= zusage();
  tipp.current ??= zusage();

  /** Schrift, Wand und Bilder im Kopf, jedes für sich. Fehlt eins, geht es ohne weiter. */
  const teile = () =>
    (bilder.current ??= [
      document.fonts.ready,
      ...[wandfoto(root.current), ...(root.current?.querySelectorAll('img') ?? [])]
        .filter((b) => b !== null)
        .map((b) => b.decode().catch(() => {})),
    ]);

  useEffect(() => {
    const ebene = root.current?.querySelector('[data-dunkel]');
    let tot = false;
    const uhren: number[] = [];
    const warte = (ms: number) =>
      new Promise<void>((r) => uhren.push(window.setTimeout(r, Math.max(0, ms))));

    void (async () => {
      if (ebene && dunkelNoch(ebene)) {
        const bis = (ms: number) => warte(ms - performance.now());
        const alles = [...teile(), papier.current!.p];
        for (const t of alles)
          void t.then(() => !tot && setSteht((s) => Math.min(1, s + 0.8 / alles.length)));
        await Promise.race([Promise.all(teile()), bis(SPAETESTENS)]);
        await Promise.race([papier.current!.p, tipp.current!.p, bis(PAPIER_BIS)]);
        await bis(MINDESTENS);
        if (tot) return;
        setSteht(1);
        await warte(AUFSTEHEN);
        if (tot) return;
        if (dunkelNoch(ebene)) {
          setAn(true);
          uhren.push(window.setTimeout(() => setDunkel(false), AUSBLENDEN));
        } else setDunkel(false);
      } else setDunkel(false);
      hell.current!.an();
    })();
    return () => {
      tot = true;
      uhren.forEach(clearTimeout);
    };
    // Läuft einmal je Aufruf.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    dunkel,
    steht,
    an,
    /** Schrift, Wand und Mann sind da. */
    geladen: () => Promise.all(teile()),
    papierDa: () => papier.current!.an(),
    /** Das Licht ist an, oder es war nie aus. */
    hell: () => hell.current!.p,
    sofort: () => tipp.current!.an(),
  };
}

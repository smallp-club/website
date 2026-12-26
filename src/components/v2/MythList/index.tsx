"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { MythDetail } from "@/content/data/myths";
import { anton } from "../Plakat/fonts";
import styles from "./MythList.module.css";
import { Kante } from "../Kante";
import { PaperSkin } from "../PaperSkin";
import { Buehne, usePapier, Wand } from "../Papier";
import { useGang } from "./useGang";

export type MythListItem = Pick<
  MythDetail,
  | "slug"
  | "category"
  | "myth"
  | "fact"
  | "sourceShort"
>;

/** Schräglagen pro Plakat, wiederholt sich. Gibt der Wand ihren Rhythmus. */
const TILTS = [-1.6, 1.1, -0.6, 1.8, -1.2, 0.7];

/**
 * MythList — die Mythen als Plakatwand.
 *
 * Wer scrollt, geht an der Wand entlang: Das Fenster bleibt stehen, die Wand
 * zieht seitlich vorbei, ein Pixel Scrollen ist ein Pixel Weg. Das macht allein
 * CSS (Scroll-Timeline). Browser ohne Scroll-Timeline, flache Fenster und wer
 * weniger Bewegung will, bekommen dieselben Plakate untereinander.
 *
 * Jeder Mythos hängt als altes Plakat an der Wand. Ein Tipp auf das Plakat,
 * und das türkise Fakt-Plakat wird darübergekleistert: es liegt im selben
 * Rasterfeld über dem Mythos, eine Kante des alten Plakats bleibt sichtbar
 * (COLOR_CONCEPT, Geltungsbereich der Doktrin: interaktiv darf cinematisch
 * sein, liest aber nie als Korrektur). Noch ein Tipp, und es löst sich wieder.
 *
 * Die Quelle steht auf dem Fakt-Plakat. „mehr dazu“ verlinkt die Einzelseite.
 * Auf /mythen fängt die Route das ab und öffnet die Seite als Overlay über
 * der Wand (mythen/(liste)/@modal). Jeder Text steht so nur einmal auf der
 * Website (Audit CQ-H3). Knopf-Text sagt, was passiert (Kethe, 2026-11-14).
 *
 * Screenreader: Button mit aria-expanded, der Fakt kommt als eigene Region.
 * Reduced Motion: kein Ankleben, kein Kleistern, Endzustand sofort (per CSS).
 */
export function MythList({
  items,
  start = 1,
  label = "alle mythen",
  teaser = false,
}: {
  items: readonly MythListItem[];
  start?: number;
  label?: string;
  /** Verwandte Mythen auf Einzelseiten: Link „diesen mythos lesen“, normaler Seitenwechsel. */
  teaser?: boolean;
}) {
  const wall = useRef<HTMLElement>(null);
  const show = useGang(wall);
  const list = (
    <ol className={styles.list} role="list">
      {items.map((m, i) => (
        <MythPoster
          key={m.slug}
          item={m}
          nr={start + i}
          tilt={TILTS[i % TILTS.length] ?? 0}
          teaser={teaser}
          onOpen={show}
        />
      ))}
    </ol>
  );
  // Auf der Einzelseite klebt oben schon ein Mythos an der Wand. Hier unten reicht Papier.
  if (teaser)
    return (
      <section className={`${styles.plain} ${anton.variable}`} aria-label={label}>
        {list}
      </section>
    );
  return (
    <section
      ref={wall}
      className={`${styles.wall} ${anton.variable}`}
      aria-label={label}
      data-grund=""
      style={
        { "--einzeln": items.length, "--paare": Math.ceil(items.length / 2) } as React.CSSProperties
      }
    >
      <div className={styles.strecke}>
        <div className={styles.weg} data-weg="" />
        <div className={styles.fenster} data-fenster="">
          <div className={styles.bahn}>
            <Wand />
            {list}
          </div>
        </div>
      </div>
      <Kante seite="unten" seed="mythen" />
    </section>
  );
}

function MythPoster({
  item: m,
  nr,
  tilt,
  teaser,
  onOpen,
}: {
  item: MythListItem;
  nr: number;
  tilt: number;
  teaser: boolean;
  /** Holt ein angeschnittenes Plakat ganz ins Bild. */
  onOpen: (poster: HTMLElement) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const factId = `${id}-fakt`;
  const number = String(nr).padStart(2, "0");

  const stack = useRef<HTMLDivElement>(null);
  const isOpen = useRef(open);
  /** Klebt den Fakt an oder zieht ihn ab. Fehlt, solange nur das HTML da ist. */
  const paste = useRef<((on: boolean) => void) | null>(null);
  usePapier(stack, {
    sheets: (el) =>
      [...el.querySelectorAll<HTMLElement>("[data-papier-ersatz]")].map((p, i) => ({
        el: p,
        seed: nr + i * 30,
        z: i * 0.006,
      })),
    options: (el) => ({
      brick: el.closest("section")?.querySelector<HTMLElement>("[data-wand]"),
      shade: teaser ? 0.34 : 0.66,
    }),
    ready(v, { flat, settle, unroll, strip }, offstage) {
      const el = stack.current;
      const [old, fact] = v.blaetter;
      if (!el || !old || !fact) return;
      const brush = v.calm ? undefined : v.studio.brush();
      if (brush) v.scene.add(brush.group);
      flat(old);
      flat(fact);
      if (!isOpen.current) fact.fade(0);
      let act: ReturnType<typeof v.play> | undefined;
      const busy = (on: boolean) => el.toggleAttribute("data-busy", on);
      paste.current = (on) => {
        v.stop(act);
        busy(true);
        flat(fact);
        if (on) {
          if (brush) v.scene.add(brush.group);
          act = v.play(
            1.4,
            (p) => unroll(v, fact, p, brush),
            () => {
              flat(fact);
              busy(false);
            },
          );
        } else {
          act = v.play(
            0.75,
            (p) => strip(fact, p, { side: 1, von: "oben", floor: old.h * 0.9 }),
            () => {
              fact.fade(0);
              busy(false);
            },
          );
        }
      };
      // Kommt es erst beim Scrollen ins Bild, legt es sich dort an die Wand.
      let io: IntersectionObserver | undefined;
      if (offstage && !v.calm && !isOpen.current) {
        settle(old, 0);
        io = new IntersectionObserver(
          ([e]) => {
            if (!e?.isIntersecting) return;
            io?.disconnect();
            v.play(0.85, (p) => settle(old, p), () => flat(old));
          },
          { threshold: 0.3 },
        );
        io.observe(el);
      }
      return () => {
        io?.disconnect();
        paste.current = null;
        busy(false);
      };
    },
  });
  useEffect(() => {
    if (isOpen.current === open) return;
    isOpen.current = open;
    paste.current?.(open);
  }, [open]);

  function toggle() {
    setOpen((v) => !v);
    if (!open && stack.current) onOpen(stack.current);
  }

  const href = `/mythen/${m.slug}`;

  return (
    <li
      className={styles.item}
      style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}
    >
      {/* Mythos und Fakt liegen immer beide im Raster. Das Feld ist von Anfang
          an so hoch wie das größere Plakat, beim Aufdecken springt nichts. */}
      <div
        ref={stack}
        className={styles.stack}
        data-open={open || undefined}
      >
        <button
          type="button"
          className={styles.mythPoster}
          aria-expanded={open}
          aria-controls={factId}
          onClick={toggle}
          data-poster=""
          data-papier-ersatz=""
        >
          <span className={styles.posterHead} data-line="">
            <span className={styles.nr} aria-hidden="true">
              {number}
            </span>
            <span className={styles.category}>{m.category}</span>
          </span>
          <span className={styles.myth}>
            <span className={styles.prefixMyth}>angeblich.</span> {m.myth}
          </span>
          <PaperSkin seed={nr} />
        </button>

        <div
          id={factId}
          className={styles.factPoster}
          role="region"
          aria-label={`fakt zu mythos ${number}`}
          aria-hidden={!open}
          data-papier-ersatz=""
        >
          <p className={styles.fact}>
            <span className={styles.prefixFact}>wahr ist.</span> {m.fact}
          </p>
          <p className={styles.source}>
            <span className={styles.sourceLabel}>quelle</span>
            {m.sourceShort}
          </p>
          <span className={styles.wet} aria-hidden="true" />
          <PaperSkin seed={nr + 30} />
        </div>

        <Buehne tief />

        {/* Leiste unten über beiden Plakaten. Der Hinweis lässt Klicks auf
            den Mythos-Knopf durch, „mehr dazu“ ist ein eigener Knopf. */}
        <div className={styles.bar}>
          <span className={styles.hint} aria-hidden="true">
            <span className={styles.hintClosed}>fakt drüberkleben</span>
            <span className={styles.hintOpen}>fakt ablösen</span>
            <span className={styles.mark} />
          </span>
          {/* Immer im HTML, damit Suchmaschinen die Einzelseiten finden. Zu
              sehen und per Tastatur erreichbar erst, wenn der Fakt klebt. */}
          {teaser ? (
            <Link href={href} className={styles.moreToggle}>
              diesen mythos lesen
            </Link>
          ) : (
            <Link
              href={href}
              scroll={false}
              data-page-swap="off"
              className={styles.moreToggle}
            >
              mehr dazu
            </Link>
          )}
        </div>
      </div>

    </li>
  );
}

"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { MythDetail } from "@/content/data/myths";
import { anton } from "../Plakat/fonts";
import styles from "./MythList.module.css";
import { PaperSkin } from "../PaperSkin";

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
 * Jeder Mythos hängt als altes Plakat an der Wand und klebt sich beim
 * Hereinscrollen an (CSS Scroll-Timeline, ohne JS). Ein Tipp auf das Plakat,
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
  return (
    <section className={`${styles.wall} ${anton.variable}`} aria-label={label}>
      <div className={styles.wallPhoto} aria-hidden="true">
        <Image
          src="/imagery/plakat/wall-dusk.webp"
          alt=""
          fill
          sizes="100vw"
          className={styles.cover}
        />
      </div>
      <div className={styles.wallShade} aria-hidden="true" />
      <ol className={styles.list} role="list">
        {items.map((m, i) => (
          <MythPoster
            key={m.slug}
            item={m}
            nr={start + i}
            tilt={TILTS[i % TILTS.length] ?? 0}
            teaser={teaser}
          />
        ))}
      </ol>
    </section>
  );
}

function MythPoster({
  item: m,
  nr,
  tilt,
  teaser,
}: {
  item: MythListItem;
  nr: number;
  tilt: number;
  teaser: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const factId = `${id}-fakt`;
  const number = String(nr).padStart(2, "0");

  function toggle() {
    setOpen((v) => !v);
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
        >
          <span className={styles.posterHead}>
            <span className={styles.nr} aria-hidden="true">
              {number}
            </span>
            <span className={styles.category}>{m.category}</span>
          </span>
          <span className={styles.myth}>
            <span className={styles.prefixMyth}>angeblich.</span> {m.myth}
          </span>
          <PaperSkin variant={nr % 2 ? "a" : "b"} />
        </button>

        <div
          id={factId}
          className={styles.factPoster}
          role="region"
          aria-label={`fakt zu mythos ${number}`}
          aria-hidden={!open}
        >
          <p className={styles.fact}>
            <span className={styles.prefixFact}>wahr ist.</span> {m.fact}
          </p>
          <p className={styles.source}>
            <span className={styles.sourceLabel}>quelle</span>
            {m.sourceShort}
          </p>
          <span className={styles.wet} aria-hidden="true" />
          <PaperSkin variant={nr % 2 ? "b" : "a"} />
        </div>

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

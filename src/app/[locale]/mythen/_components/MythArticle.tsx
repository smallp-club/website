import { Source } from "@/components/primitives/Source";
import { Chapter, Margin } from "@/components/v2/Page";
import { MythHero } from "@/components/v2/MythHero";
import {
  MYTHS_REVIEWED,
  type MediaClip,
  type MythDetail,
} from "@/content/data/myths";
import styles from "./MythArticle.module.css";

const MONTHS = [
  "januar",
  "februar",
  "märz",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "dezember",
];

/** ISO-Datum → „5. november 2026“ (lowercase wie „stand:“ auf /datenschutz). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d}. ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

/**
 * MythArticle — der Inhalt einer Mythos-Seite: Bühne, Einordnung, Medienbild,
 * Alltag, zweite Lesart, Quellen. Eine Quelle für zwei Orte: die Einzelseite
 * /mythen/[slug] und das Overlay über der Plakatwand auf /mythen. So steht
 * jeder Text nur einmal auf der Website.
 *
 * `nr` zählt die Kapitel-Ziffern; die Einzelseite zählt danach weiter.
 */
export function MythArticle({
  myth,
  nr,
}: {
  myth: MythDetail;
  nr: () => string;
}) {
  return (
    <>
      <MythHero
        category={myth.category}
        myth={myth.myth}
        fact={myth.fact}
        source={myth.sourceShort}
      />

      <Chapter
        nr={nr()}
        eyebrow={`einordnung · ${myth.category}`}
        title={myth.einordnungTitel ?? "was die zahl bedeutet."}
        aside={<Margin label="quelle">{myth.sourceShort}</Margin>}
      >
        {myth.einordnung.map((absatz, i) => (
          <p key={i}>{absatz}</p>
        ))}
      </Chapter>

      {myth.medien && myth.medien.clips.length > 0 && (
        <Chapter
          nr={nr()}
          eyebrow="medienbild"
          title="was in der zeitung stand."
        >
          <MythClips clips={myth.medien.clips} />
          {myth.medien.einordnung.map((absatz, i) => (
            <p key={i}>{absatz}</p>
          ))}
        </Chapter>
      )}

      {myth.alltag && myth.alltag.length > 0 && (
        <Chapter nr={nr()} eyebrow="alltag" title="was das im alltag heißt.">
          {myth.alltag.map((absatz, i) => (
            <p key={i}>{absatz}</p>
          ))}
        </Chapter>
      )}

      <Chapter
        nr={nr()}
        eyebrow="zweite lesart"
        title="der gesellschaftliche blick."
      >
        <p>{myth.zweiteLesart}</p>
      </Chapter>

      <Chapter
        nr={nr()}
        eyebrow="quellen"
        title="alles zum nachprüfen."
        aside={
          <Margin label="zuletzt geprüft">{formatDate(MYTHS_REVIEWED)}</Margin>
        }
      >
        <p className={styles.caption}>englische titel stehen im original.</p>
        <div className={styles.sources}>
          {myth.sources.map((s, i) => (
            <Source key={i} {...s} locale="de" />
          ))}
        </div>
      </Chapter>
    </>
  );
}

/** Schlagzeilen als Zitat, Medium + Datum darunter. Auch im Overlay (MythNote). */
export function MythClips({ clips }: { clips: MediaClip[] }) {
  return (
    <ul className={styles.clips}>
      {clips.map((c) => (
        <li key={c.medium + c.date}>
          <figure className={styles.clip}>
            <blockquote className={styles.headline}>
              {c.url ? (
                <a href={c.url} rel="noopener noreferrer nofollow">
                  „{c.headline}“
                </a>
              ) : (
                <>„{c.headline}“</>
              )}
            </blockquote>
            <figcaption className={styles.caption}>
              {c.medium} · <time dateTime={c.date}>{formatDate(c.date)}</time>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

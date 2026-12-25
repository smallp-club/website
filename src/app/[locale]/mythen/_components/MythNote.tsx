import { Source } from "@/components/primitives/Source";
import { MYTHS_REVIEWED, type MythDetail } from "@/content/data/myths";
import { Spuren } from "@/components/v2/Spuren";
import { MythClips, SteiferTeil, formatDate } from "./MythArticle";
import styles from "./MythNote.module.css";

/**
 * MythNote — die Mythos-Seite als Lesetext fürs Overlay (Varianten A und B).
 * Ohne Bühne: Mythos und Fakt hängen ja direkt dahinter an der Wand. Ohne
 * Kapitelziffern und Marginalien, die brauchen eine ganze Seitenbreite.
 * Die Texte kommen aus denselben Daten wie die Einzelseite.
 */
export function MythNote({ myth, slug }: { myth: MythDetail; slug: string }) {
  return (
    <article className={styles.note}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>{myth.category}</p>
        <h2 className={styles.title}>
          {myth.einordnungTitel ?? "was da dran ist."}
        </h2>
      </header>

      {myth.einordnung.map((absatz, i) => (
        <p key={i}>{absatz}</p>
      ))}
      <SteiferTeil absaetze={myth.genau} />

      {myth.medien && myth.medien.clips.length > 0 && (
        <section className={styles.part}>
          <h3 className={styles.sub}>was in der zeitung stand.</h3>
          <MythClips clips={myth.medien.clips} />
          {myth.medien.einordnung.map((absatz, i) => (
            <p key={i}>{absatz}</p>
          ))}
        </section>
      )}

      {myth.alltag && myth.alltag.length > 0 && (
        <section className={styles.part}>
          <h3 className={styles.sub}>was das im alltag heißt.</h3>
          {myth.alltag.map((absatz, i) => (
            <p key={i}>{absatz}</p>
          ))}
        </section>
      )}

      <section className={styles.part}>
        <h3 className={styles.sub}>worum es eigentlich geht.</h3>
        <p>{myth.zweiteLesart}</p>
      </section>

      <section className={styles.part}>
        <h3 className={styles.sub}>quellen</h3>
        <div className={styles.sources}>
          {myth.sources.map((s, i) => (
            <Source key={i} {...s} locale="de" />
          ))}
        </div>
        <p className={styles.meta}>
          zuletzt geprüft: {formatDate(MYTHS_REVIEWED)}
        </p>
      </section>

      {/* Ohne PageSwap: echter Seitenwechsel statt Overlay-Abfang. */}
      <p className={styles.full}>
        <a
          href={`/mythen/${slug}`}
          data-page-swap="off"
          className={styles.fullLink}
        >
          ganze seite öffnen
        </a>
      </p>
      <Spuren className={styles.spuren} linkClassName={styles.fullLink} />
    </article>
  );
}

import styles from './MythHero.module.css';
import { Kante } from '../Kante';
import { PaperSkin } from '../PaperSkin';
import { Aushang, Wand } from '../Papier';

export interface MythHeroProps {
  category: string;
  myth: string;
  fact: string;
  source: string;
}

/**
 * MythHero — Kopf der Mythos-Detailseite, in der Plakat-Sprache.
 *
 * Eine Backsteinwand in der Dämmerung. Der Mythos hängt dort schon länger,
 * als ausgeblichenes Plakat. Darüber wird das Fakt-Plakat geklebt, versetzt,
 * sodass der Mythos lesbar bleibt: hier wird niemand korrigiert, der Fakt
 * steht daneben (COLOR_CONCEPT, Mythos-Reveal-Doktrin).
 *
 * Bewegung: Das Fakt-Plakat wird mit der Bürste angestrichen (3D, `Aushang`).
 * Kommt das 3D-Papier nicht, streicht CSS es von oben an. Reduced Motion:
 * beide hängen sofort.
 */
export function MythHero({ category, myth, fact, source }: MythHeroProps) {
  return (
    <header className={styles.hero} data-grund="">
      <Wand />
      <div className={styles.scrim} aria-hidden="true" />
      <div className={styles.inner}>
        <p className={styles.eyebrow}>mythos · {category}</p>
        <Aushang className={styles.stack} buerste ziegel shade={0.66}>
          <div className={`${styles.poster} ${styles.posterOld}`} data-poster="" data-papier-ersatz="">
            <h1 className={styles.myth}>
              <span className={styles.mythPrefix}>angeblich.</span> {myth}
            </h1>
            <PaperSkin seed={myth} />
          </div>
          <div className={`${styles.poster} ${styles.posterFact}`} data-poster="" data-papier-ersatz="" data-spaet="">
            <p className={styles.fact}>
              <span className={styles.factPrefix}>wahr ist.</span> {fact}
            </p>
            <PaperSkin seed={fact} />
          </div>
        </Aushang>
        <p className={styles.source}>
          <span className={styles.sourceLabel}>quelle</span> {source}
        </p>
      </div>
      <Kante seite="unten" seed={myth} />
    </header>
  );
}

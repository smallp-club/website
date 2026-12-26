import { randVars, type Seed } from '../PaperSkin/papier';
import styles from './Kante.module.css';

/**
 * Übergang zwischen einer Wand und dem Papier, auf dem die Seite steht. Das Papier ist ein
 * großer Bogen und klebt auf der Wand: Sein Rand liegt über ihr und wirft einen weichen Schatten.
 *
 * Gehört in den Abschnitt mit der Wand (`position: relative`, dazu `data-grund`).
 * `oben`: Der Bogen darüber hängt ein Stück herein. `unten`: Der nächste Bogen beginnt.
 * Folgt Wand auf Wand, blendet das CSS die Kante aus.
 */
export function Kante({ seite, seed }: { seite: 'oben' | 'unten'; seed: Seed }) {
  return (
    <div
      className={`${styles.kante} ${styles[seite]}`}
      style={randVars(`${seed} ${seite}`)}
      data-kante={seite}
      aria-hidden="true"
    />
  );
}

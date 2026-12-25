import styles from './Wand.module.css';

/** Die Ziegelwand hinter Plakaten. Der Rahmen braucht `position: relative` und `isolation: isolate`. */
export function Wand() {
  return <div className={styles.wand} data-wand="" aria-hidden="true" />;
}

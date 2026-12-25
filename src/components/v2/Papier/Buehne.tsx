import styles from './Papier.module.css';

/**
 * Feld, über das sich die 3D-Fassung legt. Der Rand gibt Schatten und Rollen Platz.
 * `tief`: Hier fallen Bögen herunter. Mit `className` bestimmt der Aufrufer die Maße.
 */
export function Buehne({ className, tief }: { className?: string; tief?: boolean }) {
  const cls = [styles.buehne, className ?? styles.saum, tief && styles.tief].filter(Boolean).join(' ');
  return <span className={cls} data-papier-buehne="" aria-hidden="true" />;
}

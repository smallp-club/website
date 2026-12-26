import type { InputHTMLAttributes, ReactNode } from 'react';
import styles from './Haekchen.module.css';

interface HaekchenProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id?: string;
  /** Steht direkt am Kästchen und ist mit ihm verbunden. Braucht `id`, auch solange kein Fehler da ist. */
  fehler?: string;
  children: ReactNode;
}

/**
 * Ein Kästchen mit Satz daneben. Farben kommen vom Formular: `--haken-ink`, `--haken-fokus`,
 * `--haken-fehler`.
 */
export function Haekchen({ id, fehler, children, ...rest }: HaekchenProps) {
  const feld = (
    <label className={styles.check}>
      <input
        id={id}
        type="checkbox"
        className={styles.input}
        aria-invalid={fehler ? true : undefined}
        aria-describedby={fehler ? `${id}-fehler` : undefined}
        {...rest}
      />
      <span>{children}</span>
    </label>
  );
  if (!id) return feld;
  // Der Rahmen bleibt, wenn die Meldung kommt oder geht. Sonst baut React das Kästchen neu und leert es.
  return (
    <div className={fehler ? styles.mitFehler : undefined}>
      {feld}
      {fehler && (
        <p id={`${id}-fehler`} className={styles.fehler} role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  AKTUELL,
  FASSUNGEN,
  type Angaben,
  type ZustimmungsArt,
  type ZustimmungsFehler,
} from '@/lib/members/zustimmung';
import { Haekchen } from '../Haekchen';
import styles from './Zustimmung.module.css';

type Haken = { zustimmung?: boolean; ab16?: boolean };

interface ZustimmungProps {
  art: ZustimmungsArt;
  /** Vom Server. Kommt er neu, springt der Fokus zum ersten Kästchen, an dem etwas fehlt. */
  fehler?: ZustimmungsFehler | null;
  /** Was die Person vor dem letzten Absenden angekreuzt hatte. Beim ersten Mal leer. */
  zuletzt?: Angaben;
}

/**
 * Die Zustimmung und „mindestens 16“, nie vorangekreuzt. Steht in jedem Formular, das Berichte,
 * Kommentare oder Reaktionen annimmt. Wortlaut und Prüfung: `lib/members/zustimmung.ts`.
 */
export function Zustimmung({ art, fehler, zuletzt }: ZustimmungProps) {
  const id = useId();
  const kasten = useRef<HTMLDivElement>(null);
  /** Was seit der letzten Antwort vom Server angekreuzt wurde. Dort ist die Meldung erledigt. */
  const [seitdem, setSeitdem] = useState<{ nach?: ZustimmungsFehler | null } & Haken>({});
  const haken = seitdem.nach === fehler ? seitdem : {};
  const setze = (feld: keyof Haken, an: boolean) =>
    setSeitdem({ ...haken, nach: fehler, [feld]: an });
  const fassung = AKTUELL[art];
  const { zustimmung, ab16 } = FASSUNGEN[fassung]!;

  useEffect(() => {
    if (fehler) kasten.current?.querySelector<HTMLInputElement>('[aria-invalid]')?.focus();
  }, [fehler]);

  return (
    <div ref={kasten} className={styles.kasten}>
      <Haekchen
        id={`${id}-zustimmung`}
        name="zustimmung"
        value={fassung}
        required
        defaultChecked={zuletzt?.zustimmung === fassung}
        onChange={(e) => setze('zustimmung', e.target.checked)}
        fehler={haken.zustimmung ? undefined : fehler?.zustimmung}
      >
        {zustimmung.map((zeile, i) => {
          const letzte = i === zustimmung.length - 1;
          return (
            <span key={zeile} className={styles.zeile}>
              {letzte ? zeile.replace(/datenschutz\.$/, '') : `${zeile} `}
              {letzte && (
                <>
                  {/* Eigener Tab, sonst ist weg, was gerade im Formular steht. */}
                  <a href="/datenschutz" target="_blank" rel="noopener">
                    datenschutz
                  </a>
                  .
                </>
              )}
            </span>
          );
        })}
      </Haekchen>
      <Haekchen
        id={`${id}-ab16`}
        name="ab16"
        value="ja"
        required
        defaultChecked={zuletzt?.ab16 === 'ja'}
        onChange={(e) => setze('ab16', e.target.checked)}
        fehler={haken.ab16 ? undefined : fehler?.ab16}
      >
        {ab16}
      </Haekchen>
    </div>
  );
}

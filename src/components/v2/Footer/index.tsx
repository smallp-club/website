import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import styles from './Footer.module.css';
import { Kante } from '../Kante';
import { PaperSkin } from '../PaperSkin';
import { Aushang } from '../Papier';

export interface FooterProps {
  /** Aktuelle Memberzahl, kommt gecacht aus Supabase. */
  memberCount: number;
}

const ROOMS = [
  { href: '/club', label: 'club' },
  { href: '/mythen', label: 'mythen' },
  { href: '/normal', label: 'bin ich normal?' },
  { href: '/stimmen', label: 'stimmen' },
  { href: '/partner', label: 'für organisationen' },
] as const;

/** Was hilft, steht vorn, das Rechtliche hinten. */
const SMALL_PRINT = [
  { href: '/hilfe', label: 'hilfe' },
  { href: '/kontakt', label: 'kontakt' },
  { href: '/privacy/anonym-bleiben', label: 'anonym bleiben' },
  { href: '/hausregeln', label: 'hausregeln' },
  { href: '/datenschutz', label: 'datenschutz' },
  { href: '/impressum', label: 'impressum' },
] as const;

function memberLine(count: number): string {
  const noun = count === 1 ? 'mit-glied' : 'mit-glieder';
  return `${count.toLocaleString('de-DE')} ${noun}. auch ohne-glied.`;
}

function Kopf({ memberCount }: FooterProps) {
  return (
    <div className={styles.printHead}>
      <p className={styles.members}>{memberLine(memberCount)}</p>
      <Image
        src="/brand/smallpclub-mark-turquoise.svg"
        alt=""
        loading="eager"
        width={44}
        height={46}
        className={styles.mark}
      />
    </div>
  );
}

function Tagline() {
  return (
    <p className={styles.tagline}>
      <span>no measure,</span>
      <span>no pressure.</span>
    </p>
  );
}

function Fuss() {
  return (
    <div className={styles.printFoot} data-line="">
      <p className={styles.manifesto}>ja, wir reden hier über penisse.</p>
      <p className={styles.signoff}>wir sind ein club. ohne uns zu messen.</p>
    </div>
  );
}

/** Startwerte der Bögen, damit jeder anders knittert. */
const BAHNEN = [2, 13, 24] as const;

/**
 * Footer V2 „Großplakat“. Server-Komponente.
 *
 * Jede Seite endet an derselben Plakatwand: ein letztes Großplakat, in drei
 * Bahnen abgerollt, die Tagline läuft über die Stöße. Geklebt ist es von Hand,
 * jede Bahn sitzt ein paar Millimeter anders. Am Handy hängen die drei Bögen
 * untereinander, dort liegen die Stöße zwischen den Zeilen. Darunter auf dem Beton
 * die Räume, das Verb-Pärchen und der Druckvermerk mit dem Kleingedruckten, wie
 * unten auf jedem echten Plakat. Das Papier ist 3D (`Aushang`) und lädt erst,
 * wenn der Fuß näher kommt.
 * Die Bildmarke steht hier als Druck auf dem Plakat (einziger erlaubter Ort).
 */
export function Footer({ memberCount }: FooterProps) {
  return (
    <footer className={styles.footer}>
      <Kante seite="oben" seed="fuss" />
      <h2 className="sr-only">fußzeile</h2>

      <Aushang className={styles.billboard} art="abrollen" dicht shade={0.75}>
        <div className={styles.breit}>
          {BAHNEN.map((saat, i) => (
            <div
              key={saat}
              className={styles.bahn}
              data-poster=""
              data-papier-ersatz=""
              data-saat={saat}
              // Jede Bahn trägt denselben Druck und zeigt ihren Teil. Vorgelesen wird er einmal.
              aria-hidden={i > 0 || undefined}
            >
              <div className={styles.schnitt}>
                <div className={styles.print}>
                  <Kopf memberCount={memberCount} />
                  <Tagline />
                  <Fuss />
                </div>
              </div>
              <PaperSkin seed={saat} />
            </div>
          ))}
        </div>
        <div className={styles.hoch}>
          {[
            <Kopf key="kopf" memberCount={memberCount} />,
            <Tagline key="tagline" />,
            <Fuss key="fuss" />,
          ].map((teil, i) => (
            <div
              key={BAHNEN[i]}
              className={styles.bahn}
              data-poster=""
              data-papier-ersatz=""
              data-saat={BAHNEN[i]}
            >
              <div className={styles.print}>{teil}</div>
              <PaperSkin seed={BAHNEN[i]!} />
            </div>
          ))}
        </div>
      </Aushang>

      <div className={styles.below}>
        <nav aria-label="räume">
          <ul className={styles.rooms} role="list">
            {ROOMS.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className={styles.room}>
                  {r.label.endsWith('?') ? r.label : `${r.label}.`}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <ul className={styles.verbs} role="list">
          <li>
            <Link href="/shop" className={styles.verb}>
              <span className={styles.verbWord}>mitnehmen</span>
              <span className={styles.verbTarget}>
                shop <span aria-hidden="true">→</span>
              </span>
            </Link>
          </li>
          <li>
            <Link href="/unterstuetzen" className={styles.verb}>
              <span className={styles.verbWord}>weitergeben</span>
              <span className={styles.verbTarget}>
                unterstützen <span aria-hidden="true">→</span>
              </span>
            </Link>
          </li>
        </ul>
      </div>

      <div className={styles.imprint}>
        <p className={styles.imprintName}>small p club · smallp.club</p>
        <nav aria-label="kleingedrucktes">
          <ul className={styles.fine} role="list">
            {SMALL_PRINT.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className={styles.fineLink}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}

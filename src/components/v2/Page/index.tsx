import { Children, type ReactNode } from 'react';
import { LinkButton } from '@/components/primitives/LinkButton';
import { Link } from '@/i18n/navigation';
import styles from './Page.module.css';
import { Kante } from '../Kante';
import { Aushang, Wand } from '../Papier';
import { PaperSkin } from '../PaperSkin';
import { toNumber } from '../PaperSkin/papier';
import { rissVars } from '../PaperSkin/riss';
import { Tape } from '../Tape';
import { Place } from '../Place';
import { PLACES, type PlaceName } from '../Place/places';

/**
 * Innenseiten-System V2 in der Plakat-Sprache der Startseite.
 *
 * Kopf = Wand mit Titelplakat. Darunter gilt überall dasselbe Raster (tokens/v2.css):
 * Titel und Text beginnen an der Außenkante, alles Zweite (Zettel, Foto, kurzes
 * Nachbarkapitel im `Pair`) an der Textkante. Der Beitritt kommt aus `../Beitritt`.
 * Inhalte kommen als Props, Bausteine sind Server-Komponenten.
 */

/* ─── Seite ──────────────────────────────────────────────────────── */

/** `as="div"`: Papiergrund ohne eigenes <main>, z. B. im Overlay über einer Seite. */
export function Page({ children, as = 'main' }: { children: ReactNode; as?: 'main' | 'div' }) {
  if (as === 'div') return <div className={styles.page}>{children}</div>;
  return (
    <main id="main-content" className={styles.page}>
      {children}
    </main>
  );
}

/** Kapitel auf dunkler Wand, die nach unten hin noch dunkler wird. Für Seiten, die man nachts
 *  liest: Helles Papier würde dort blenden. Zettel und Plakate darauf bleiben aus Papier. */
export function Nacht({ children }: { children: ReactNode }) {
  return (
    <div className={styles.nacht} data-grund="nacht">
      {children}
    </div>
  );
}

/* ─── Kopf ───────────────────────────────────────────────────────── */

export interface PageHeadProps {
  eyebrow: string;
  title: ReactNode;
  /** Der Satz vom Flyer, der hierher führt. Sein Plakat ist schon abgerissen: Oben hängt noch
   *  der Streifen mit dem Satz, darunter steht `title` als Antwort. Ersetzt die kleine Zeile. */
  frage?: string;
  lead?: ReactNode;
  /** Optional rechts neben dem Kopf, z. B. ein Snapshot. */
  aside?: ReactNode;
  /** Die eine Handlung der Seite, direkt unter dem Lead: `LinkButton`. */
  action?: ReactNode;
  /** Optional unter dem Lead, auf einem Papierbogen (Formular, Hinweis, Liste). */
  children?: ReactNode;
  /** Titel nur für Screenreader (z. B. Mythos-Detail mit eigener Bühne). */
  titleHidden?: boolean;
  /** Das Plakat klebt auf der Ziegelwand, die darunter weitergeht. Nur auf /mythen. */
  ziegel?: boolean;
  /** Der Ort, an dem das Plakat hängt. Kommt als 3D-Bühne, siehe `Place`. */
  place?: PlaceName;
  /** Papierfarbe des Titelplakats. */
  poster?: 'paper' | 'act';
  /** `klein`: ruhiges, kleineres Titelplakat ohne Bewegung. Für den Mit-glied- und Admin-Bereich,
   *  wo man oft vorbeikommt und etwas erledigt. */
  size?: 'gross' | 'klein';
}

/** Wo der ältere Bogen hinter dem Plakat hervorschaut. */
const LOOKS = ['right', 'low'] as const;

/** Was von einem Bogen noch hängt, den jemand abgerissen hat. */
function Rest({ satz }: { satz: string }) {
  return (
    <span className={styles.rest} data-rest={satz} style={rissVars(satz)}>
      <span className={styles.restKern} />
      <span className={styles.restBogen}>
        <span className={styles.restSatz}>{satz}</span>
        <PaperSkin seed={`${satz} rest`} sheen={false} />
      </span>
    </span>
  );
}

/** Titelplakat. Das Papier ergibt sich aus dem Seitennamen. */
function TitlePoster({
  name,
  title,
  frage,
  act,
  whole,
  still,
  ziegel,
}: {
  name: string;
  title: ReactNode;
  frage?: string;
  act: boolean;
  /** Hängt an einem 3D-Ort, ohne alten Bogen dahinter. */
  whole: boolean;
  /** Hängt einfach da, ohne 3D und ohne alten Bogen dahinter. */
  still: boolean;
  ziegel: boolean;
}) {
  const look = LOOKS[toNumber(name) % LOOKS.length]!;
  const poster = (
    <div className={[styles.headPoster, act ? styles.headPosterAct : ''].join(' ')}>
      <div
        className={styles.posterSheet}
        data-poster=""
        data-papier-ersatz={whole || still ? undefined : ''}
      >
        <h1 className={styles.title}>
          {frage ? (
            <>
              <Rest satz={frage} /> <span className={styles.antwort}>{title}</span>
            </>
          ) : (
            title
          )}
        </h1>
        <p className={styles.posterFoot} data-line="" aria-hidden="true">
          <span>no measure, no pressure.</span>
          <span>small p club</span>
        </p>
        <PaperSkin seed={name} />
      </div>
    </div>
  );
  // An einem Ort hängt `Place` das Plakat auf, sonst `Aushang`.
  if (whole || still) return <div className={styles.headStage}>{poster}</div>;
  return (
    <Aushang className={styles.headStage} ziegel={ziegel} shade={ziegel ? 0.66 : 0.4}>
      <span
        className={`${styles.scrap} ${look === 'right' ? styles.scrapRight : styles.scrapLow}`}
        data-papier-ersatz=""
        aria-hidden="true"
      >
        <PaperSkin seed={`${name} rest`} sheen={false} />
      </span>
      {poster}
    </Aushang>
  );
}

/** Seitenkopf. Ohne `place` und `ziegel` ist es die helle Putzwand. */
export function PageHead({
  eyebrow,
  title,
  frage,
  lead,
  aside,
  action,
  children,
  titleHidden,
  ziegel = false,
  place,
  poster = 'paper',
  size = 'gross',
}: PageHeadProps) {
  const klein = size === 'klein' && !place;
  return (
    <header
      className={[
        styles.head,
        place ? styles.headPlace : ziegel ? styles.headZiegel : styles.headPutz,
        klein ? styles.headKlein : '',
        aside ? styles.headSplit : '',
      ].join(' ')}
      data-grund=""
      data-ink={place && PLACES[place].ink}
      data-ding={(place && 'ding' in PLACES[place]) || undefined}
      data-knapp={(place && 'knapp' in PLACES[place]) || undefined}
    >
      {place && <Place name={place} />}
      {ziegel && <Wand />}
      <div className={styles.headInner} data-inner="">
        <div className={styles.headMain}>
          {!frage && <p className={styles.eyebrow}>{eyebrow}</p>}
          {titleHidden ? (
            <h1 className={styles.srOnly}>{title}</h1>
          ) : (
            <TitlePoster
              name={eyebrow}
              title={title}
              frage={frage}
              act={poster === 'act'}
              whole={place !== undefined}
              still={klein}
              ziegel={ziegel}
            />
          )}
          {/* Auf Ziegeln steht kein Fließtext: Die Fugen laufen durch die Zeilen. Er hängt als Zettel da. */}
          {lead &&
            (ziegel ? (
              <div className={`${styles.headSheet} ${styles.leadZettel}`}>
                <p className={styles.lead}>{lead}</p>
                <PaperSkin seed={`${eyebrow} zettel`} sheen={false} />
              </div>
            ) : (
              <p className={styles.lead}>{lead}</p>
            ))}
          {action && <div className={styles.headAction}>{action}</div>}
          {/* `toArray` lässt leere Bedingungen weg. Sonst hinge ohne Meldung ein leerer Bogen da. */}
          {Children.toArray(children).length > 0 && (
            <div className={styles.headSheet}>
              {children}
              <PaperSkin seed={`${eyebrow} bogen`} sheen={false} />
            </div>
          )}
        </div>
        {aside && <div className={styles.headAside}>{aside}</div>}
      </div>
      <Kante seite="unten" seed={eyebrow} />
    </header>
  );
}

/* ─── Kapitel ────────────────────────────────────────────────────── */

export interface ChapterProps {
  /** Kleine Zeile über dem Titel. Sparsam: höchstens an jedem dritten Kapitel. */
  eyebrow?: string;
  title?: ReactNode;
  children?: ReactNode;
  /** Rechts an der Textkante: Zettel (Margin), Snapshot, Zitate. */
  aside?: ReactNode;
  /** Abschnitt auf vertieftem Papier. */
  sunken?: boolean;
  id?: string;
}

export function Chapter({ eyebrow, title, children, aside, sunken, id }: ChapterProps) {
  const headingId = id ? `${id}-h` : undefined;
  return (
    <section
      id={id}
      className={[styles.chapter, sunken ? styles.sunken : ''].join(' ')}
      aria-labelledby={title ? headingId : undefined}
      aria-label={title ? undefined : eyebrow}
    >
      <div className={[styles.chapterGrid, aside ? styles.chapterSplit : ''].join(' ')}>
        <div className={styles.chapterMain}>
          {eyebrow && <p className={styles.chapterEyebrow}>{eyebrow}</p>}
          {title && (
            <h2 id={headingId} className={styles.h2}>
              {title}
            </h2>
          )}
          {children && <div className={styles.prose}>{children}</div>}
        </div>
        {aside && <aside className={styles.margin}>{aside}</aside>}
      </div>
    </section>
  );
}

/** Kurze Kapitel nebeneinander, das zweite beginnt an der Textkante.
 *  Mehrere in einer Spalte: `<div>` darum. */
export function Pair({ children }: { children: ReactNode }) {
  return <div className={styles.pair}>{children}</div>;
}

/** Lange Texte zum Nachschlagen (Impressum, Datenschutz): links die Kapitel, rechts das
 *  Verzeichnis, das beim Lesen stehen bleibt. Auf dem Handy steht es davor. */
export function Nachschlagen({
  items,
  children,
}: {
  items: { id: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <div className={styles.nachschlagen}>
      <nav className={styles.verzeichnis} aria-label="auf dieser seite">
        <p className={styles.verzeichnisTitel}>auf dieser seite</p>
        <ul role="list">
          {items.map((it) => (
            <li key={it.id}>
              <a href={`#${it.id}`}>{it.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.kapitelListe}>{children}</div>
    </div>
  );
}

/** Volle Rasterbreite, z. B. für Listen und Karten. */
export function Wide({
  children,
  label,
  title,
  lead,
}: {
  children: ReactNode;
  /** Name für Vorleseprogramme, wenn es keinen sichtbaren Titel gibt. */
  label?: string;
  title?: ReactNode;
  lead?: ReactNode;
}) {
  return (
    <section className={styles.wide} aria-label={label}>
      {title && (
        <div className={styles.wideHead}>
          <h2 className={styles.h2}>{title}</h2>
          {lead && <p className={styles.wideLead}>{lead}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/* ─── Textbausteine ──────────────────────────────────────────────── */

export interface Point {
  lead: string;
  text: ReactNode;
}

/** Liste mit fett gesetztem Anfang, dann ein Satz. */
export function Points({ items }: { items: Point[] }) {
  return (
    <ul className={styles.points} role="list">
      {items.map((p) => (
        <li key={p.lead}>
          <strong>{p.lead}</strong> {p.text}
        </li>
      ))}
    </ul>
  );
}

export function SubHead({ children }: { children: ReactNode }) {
  return <h3 className={styles.h3}>{children}</h3>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

/** Fragen mit Antwort, aufklappbar. */
export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className={styles.faq}>
      {items.map((it) => (
        <details key={it.q} className={styles.faqItem}>
          <summary className={styles.faqQ}>
            <span>{it.q}</span>
            <span className={styles.faqMark} aria-hidden="true" />
          </summary>
          <div className={styles.faqA}>{it.a}</div>
        </details>
      ))}
    </div>
  );
}

/** Marginalie als Zettel mit Klebeband: kleine Beschriftung über Quelle oder Notiz. */
export function Margin({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.marginNote}>
      <Tape seed={label} />
      <span className={styles.marginLabel}>{label}</span>
      <span className={styles.marginText}>{children}</span>
      <PaperSkin seed={`zettel ${label}`} sheen={false} />
    </div>
  );
}

/** Seitenende ohne Formular: ein Satz, ein Knopf. `oder`: ein zweiter Weg, leise darunter. */
export function EndLink({
  line,
  href,
  label,
  oder,
}: {
  line: string;
  href: string;
  label: string;
  oder?: { text: string; href: string; label: string };
}) {
  return (
    <div className={styles.endLink}>
      <p className={styles.endLine}>{line}</p>
      <LinkButton href={href} variant="accent">
        {label}
      </LinkButton>
      {oder && (
        <p className={styles.endOder}>
          {oder.text}{' '}
          <Link href={oder.href} className={styles.link}>
            {oder.label}
          </Link>
        </p>
      )}
    </div>
  );
}

/** Hinweis-Kasten im Seitenkopf (Fehler, Bestätigung). */
export function Notice({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.notice} role="status">
      {eyebrow && <p className={styles.chapterEyebrow}>{eyebrow}</p>}
      <h2 className={styles.noticeTitle}>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export { styles as pageStyles };

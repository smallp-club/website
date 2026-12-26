/** Inhalt der Übersicht ohne Shell und Login, damit /preview/mitglied ihn zeigen kann. */

import Link from 'next/link';
import type { Echo } from '@/lib/members/resonance-shared';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import type { OwnStory } from '@/lib/members/stories';
import { Bericht, EchoText, echoSaetze } from '@/components/v2/Bericht';
import { Einladung } from '@/components/v2/Einladung';
import { Chapter, PageHead, Wide, pageStyles } from '@/components/v2/Page';
import type { Aufgabe } from '@/lib/members/aufgaben';
import { hatZettel, NichtsZuTun, ZuTun } from '../admin/_components/ZuTun';
import { MitGliedKarte } from '../_components/MitGliedKarte';
import { excerpt, PROMPT_LABEL, standLabel } from '../erfahrungen/neu/story-types';
import { KontoChapter } from './KontoChapter';
import type { ZustimmungZeileProps } from './ZustimmungZeile';
import styles from './eingang.module.css';
import { Clubname } from '@/components/v2/Clubname';

/**
 * Berichts-Liste: aktuelles Jahr → Tag + Monat; andere Jahre → mit Jahr.
 * Konsistente Brand-Date-Logik: zeige nur was nicht offensichtlich ist.
 */
function formatBerichtDate(iso: string): string {
  const d = new Date(iso);
  const nowYear = new Date().getFullYear();
  const sameYear = d.getFullYear() === nowYear;
  return new Intl.DateTimeFormat('de-DE', {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'Europe/Berlin',
  })
    .format(d)
    .toLowerCase();
}

/** So viele Zeilen zeigt die Übersicht, der Rest steht unter „alle ansehen“. */
const ZEILEN = 4;

interface EingangContentProps {
  pseudonym: string;
  joinedDate: string;
  /** Neueste zuerst. `null`, wenn die Datenbank gerade nicht antwortet. */
  stories: OwnStory[] | null;
  /** Was andere dagelassen haben, je Bericht. Ohne Echo fehlt der Eintrag. */
  echo: Record<string, Echo>;
  newsletterOptIn: boolean;
  newsletterAction: (formData: FormData) => Promise<void>;
  /** Zustimmung zu Kommentaren und Reaktionen, für das Kapitel „konto“. */
  zustimmung: ZustimmungZeileProps;
  /** Wie viele über den eigenen Link gekommen sind. Fehlt, solange nicht gezählt wird. */
  angeworben?: number;
  /** Nur für Admins: was zu tun ist. `null`, wenn die Datenbank gerade nicht antwortet. */
  aufgaben?: Aufgabe[] | null;
}

export function EingangContent({
  pseudonym,
  joinedDate,
  stories,
  echo,
  newsletterOptIn,
  newsletterAction,
  zustimmung,
  angeworben,
  aufgaben,
}: EingangContentProps) {
  const storyCount = stories?.length ?? 0;
  // Der neueste Bericht mit Echo hängt als Blatt da. Nie der mit den meisten: Das hier ist kein Ranking.
  const blatt = stories?.find((s) => echo[s.id]);
  const zeilen = (stories ?? []).filter((s) => s !== blatt).slice(0, ZEILEN);
  return (
    <>
      {/* 1. ANKUNFT */}
      <PageHead
        eyebrow="übersicht"
        size="klein"
        title={<Clubname vor="moin, " name={pseudonym} nach="." />}
        lead={
          <>
            mit-glied seit {joinedDate.toLowerCase()}.
            {storyCount === 0
              ? ''
              : storyCount === 1
                ? ' ein bericht.'
                : ` ${storyCount} berichte.`}
            {aufgaben?.length === 0 && (
              <>
                {' '}
                <NichtsZuTun />
              </>
            )}
          </>
        }
      >
        {hatZettel(aufgaben) && <ZuTun aufgaben={aufgaben} />}
      </PageHead>

      {/* 2. KARTE — frei, kein Card-Wrap */}
      <Wide label="deine karte">
        <div className={styles.sectionHead}>
          <p className={pageStyles.chapterEyebrow}>deine karte</p>
          <Link href="/mit-glied/karte" className={[pageStyles.link, styles.action].join(' ')}>
            als bild, video oder auf papier
          </Link>
        </div>
        <div className={styles.karteWrap}>
          <MitGliedKarte pseudonym={pseudonym} joinedDate={joinedDate} />
        </div>
      </Wide>

      {/* 3. BERICHTE */}
      {blatt && (
        <Chapter
          id="echo"
          eyebrow="deine berichte"
          title={echoSaetze(echo[blatt.id]!)[0]}
          aside={
            <div className={styles.blatt}>
              <Bericht
                seed={0}
                satzanfang={PROMPT_LABEL[blatt.prompt_key]}
                text={excerpt(blatt.body, 240)}
                fuss={
                  <Link href={`/mit-glied/erfahrungen/${blatt.id}`} className={styles.blattZiel}>
                    deinen bericht öffnen
                  </Link>
                }
                echo={echo[blatt.id]}
              />
            </div>
          }
        >
          <EchoText echo={echo[blatt.id]!} />
          {zeilen.length === 0 && <Aktionen />}
        </Chapter>
      )}
      {(!blatt || zeilen.length > 0) && (
        <Chapter eyebrow={blatt ? 'deine anderen berichte' : 'deine berichte'}>
          {stories === null ? (
            <p>deine berichte laden gerade nicht. weg sind sie nicht, schau gleich nochmal rein.</p>
          ) : zeilen.length === 0 ? (
            <>
              <p>
                {SCHREIBEN_OFFEN
                  ? 'noch nichts geschrieben. wenn du was hast, schreib’s.'
                  : 'noch nichts geschrieben. gerade geht das auch nicht.'}
              </p>
              <Link
                href="/mit-glied/erfahrungen/neu"
                className={[pageStyles.link, styles.action].join(' ')}
              >
                {SCHREIBEN_OFFEN
                  ? 'ersten bericht schreiben →'
                  : 'warum schreiben gerade nicht geht'}
              </Link>
            </>
          ) : (
            <>
              <ul className={styles.list} role="list">
                {zeilen.map((s) => (
                  <li key={s.id} className={styles.item}>
                    <Link href={`/mit-glied/erfahrungen/${s.id}`} className={styles.berichtLink}>
                      <span className={styles.berichtPrompt}>{PROMPT_LABEL[s.prompt_key]}</span>
                      <span className={styles.berichtMeta}>
                        <span className={styles.berichtStatus} data-status={s.status}>
                          {echo[s.id] ? echoSaetze(echo[s.id]!)[0] : standLabel(s)}
                        </span>
                        <span className={styles.berichtDate}>
                          {formatBerichtDate(s.created_at)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Aktionen alle={storyCount > 1} />
            </>
          )}
        </Chapter>
      )}

      {/* 4. MITLESEN */}
      <Chapter eyebrow="mitlesen" sunken>
        <ul className={styles.list} role="list">
          <li className={styles.item}>
            <Link href="/mit-glied/werkstatt" className={styles.raumLink}>
              <span className={styles.raumLabel}>werkstatt</span>
              <span className={styles.raumBody}>
                texte, an denen wir noch sitzen. gerade ist nichts drin.
              </span>
            </Link>
          </li>
          <li className={styles.item}>
            <Link href="/mit-glied/keller" className={styles.raumLink}>
              <span className={styles.raumLabel}>quellen-keller</span>
              <span className={styles.raumBody}>alles was hinter den fakten steht, sortiert.</span>
            </Link>
          </li>
          <li className={styles.item}>
            <Link href="/mit-glied/post" className={styles.raumLink}>
              <span className={styles.raumLabel}>post</span>
              <span className={styles.raumBody}>
                unsere post zum nachlesen. gerade ist nichts drin.
              </span>
            </Link>
          </li>
        </ul>
      </Chapter>

      {/* 5. EINLADUNG: erst wenn es etwas gab, fragt der Club nach etwas */}
      <Einladung zahl={angeworben} />

      {/* 6. KONTO */}
      <KontoChapter
        pseudonym={pseudonym}
        joinedDate={joinedDate}
        newsletterOptIn={newsletterOptIn}
        newsletterAction={newsletterAction}
        zustimmung={zustimmung}
      />
    </>
  );
}

function Aktionen({ alle = false }: { alle?: boolean }) {
  const link = [pageStyles.link, styles.action].join(' ');
  return (
    <div className={styles.linkRow}>
      <Link href="/mit-glied/erfahrungen/neu" className={link}>
        {SCHREIBEN_OFFEN ? 'neuen bericht schreiben →' : 'warum schreiben gerade nicht geht'}
      </Link>
      {alle && (
        <Link href="/mit-glied/erfahrungen" className={link}>
          alle ansehen
        </Link>
      )}
    </div>
  );
}

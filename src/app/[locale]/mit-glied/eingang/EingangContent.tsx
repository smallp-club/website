/** Inhalt der Übersicht ohne Shell und Login, damit /preview/mitglied ihn zeigen kann. */

import Link from 'next/link';
import type { StoryRow } from '@/lib/supabase/types';
import { Einladung } from '@/components/v2/Einladung';
import { Chapter, PageHead, Wide, pageStyles } from '@/components/v2/Page';
import { MitGliedKarte } from '../_components/MitGliedKarte';
import { KontoChapter } from './KontoChapter';
import styles from './eingang.module.css';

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
  }).format(d);
}

const PROMPT_LABEL: Record<string, string> = {
  das_hab_ich_mal_geglaubt: 'das hab ich mal geglaubt',
  das_hat_mich_entlastet: 'das hat mich entlastet',
  das_hat_mich_begleitet: 'das hat mich begleitet',
  das_hab_ich_anderen_gesagt: 'das hab ich anderen gesagt',
  das_wuensche_ich_mir: 'das wünsche ich mir',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'in prüfung',
  approved: 'veröffentlicht',
  rejected: 'nicht durch',
};

export type StoryPreview = Pick<StoryRow, 'id' | 'prompt_key' | 'status' | 'created_at'>;

interface EingangContentProps {
  pseudonym: string;
  joinedDate: string;
  stories: StoryPreview[];
  storyCount: number;
  newsletterOptIn: boolean;
  newsletterAction: (formData: FormData) => Promise<void>;
  /** Wie viele über den eigenen Link gekommen sind. Fehlt, solange nicht gezählt wird. */
  angeworben?: number;
}

export function EingangContent({
  pseudonym,
  joinedDate,
  stories,
  storyCount,
  newsletterOptIn,
  newsletterAction,
  angeworben,
}: EingangContentProps) {
  return (
    <>
      {/* 1. ANKUNFT */}
      <PageHead
        eyebrow="übersicht"
        size="klein"
        title={`moin, ${pseudonym}.`}
        lead={
          <>
            mit-glied seit {joinedDate.toLowerCase()}.
            {storyCount === 0
              ? ''
              : storyCount === 1
                ? ' ein bericht.'
                : ` ${storyCount} berichte.`}
          </>
        }
      />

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
      <Chapter eyebrow="deine berichte">
        {stories.length === 0 ? (
          <>
            <p>noch nichts geschrieben. wenn du was hast, schreib&apos;s.</p>
            <Link
              href="/mit-glied/erfahrungen/neu"
              className={[pageStyles.link, styles.action].join(' ')}
            >
              ersten bericht schreiben →
            </Link>
          </>
        ) : (
          <>
            <ul className={styles.list} role="list">
              {stories.map((s) => (
                <li key={s.id} className={styles.item}>
                  <Link href={`/mit-glied/erfahrungen/${s.id}`} className={styles.berichtLink}>
                    <span className={styles.berichtPrompt}>
                      {PROMPT_LABEL[s.prompt_key] ?? s.prompt_key}
                    </span>
                    <span className={styles.berichtMeta}>
                      <span className={styles.berichtStatus} data-status={s.status}>
                        {STATUS_LABEL[s.status] ?? s.status}
                      </span>
                      <span className={styles.berichtDate}>{formatBerichtDate(s.created_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className={styles.linkRow}>
              <Link
                href="/mit-glied/erfahrungen/neu"
                className={[pageStyles.link, styles.action].join(' ')}
              >
                neuen bericht schreiben →
              </Link>
              {storyCount > 0 && (
                <Link
                  href="/mit-glied/erfahrungen"
                  className={[pageStyles.link, styles.action].join(' ')}
                >
                  alle ansehen
                </Link>
              )}
            </div>
          </>
        )}
      </Chapter>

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
      />
    </>
  );
}

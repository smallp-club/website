/**
 * /stimmen — Public-Wall mit kuratierten Erfahrungsberichten.
 *
 * Public-accessible (kein Auth-Gate). Zeigt nur Stories mit status='approved',
 * sortiert nach `approved_at desc`. Author wird als Pseudonym dargestellt
 * (oder `alter-/alte-/altes-`-Marker bei gelöschten Accounts).
 *
 * Sub-Bau-Stand: kein Pagination, hartes Limit 100. Filter nach Prompt-Key
 * kommt bei Wachstum (50+ Berichte).
 *
 * Brand-Doktrin: editorial, kein Engagement-Feed. Report-Knopf unter jedem
 * Bericht (dezenter Trigger).
 *
 * Resonanz (seit 2026-11-14, Entscheidung Kethe): eingeloggte Mitglieder sehen
 * unter jedem Bericht Herz (Reaktionen) + Sprechblase (Kommentare). Nutzbar
 * erst 24 h nach Kontoanlage, Kommentare erst nach Kethes Freigabe.
 * Besucher ohne Konto sehen davon nichts.
 */

import { Chapter, EndLink, Note, Page, PageHead, Wide } from '@/components/v2/Page';
import { Absender, Bericht } from '@/components/v2/Bericht';
import { Snapshot } from '@/components/v2/Snapshot';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentMember } from '@/lib/members/auth';
import { canEngage, engageAllowedAt, loadResonance } from '@/lib/members/resonance';
import type { StoryResonance as StoryResonanceData } from '@/lib/members/resonance-shared';
import { StoryResonance } from './_components/StoryResonance';
import { zustimmungAmKonto } from '@/lib/members/zustimmung';
import type { StoryRow } from '@/lib/supabase/types';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { PROMPT_LABEL, PROMPT_OPTIONS } from '../mit-glied/erfahrungen/neu/story-types';
import { ReportForm } from './_components/ReportForm';
import styles from './stimmen.module.css';
import { pageMetadata } from '@/lib/seo';
import { MACHER, VOM_CLUB, VOM_CLUB_TEXT } from '@/content/macher';
import { fehlerKurz } from '@/lib/fehler';

export const metadata = pageMetadata({
  path: '/stimmen',
  title: 'stimmen.',
  description:
    'was männer über penisgröße, umkleide und scham aufgeschrieben haben. unter clubnamen, von hand gelesen.',
  indexable: false, // dünn, bis mehr berichte da sind
});

const DATE_LONG = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

/** Der Titel sagt, was wirklich da ist. */
function kopfTitel(berichte: number) {
  if (berichte === 0)
    return SCHREIBEN_OFFEN ? 'hier schreiben mit-glieder.' : 'hier ist noch platz.';
  if (berichte === 1) return 'jemand hat angefangen.';
  return 'mit-glieder erzählen.';
}

export default async function StimmenPage() {
  // Server-Client (anon-key) statt Service-Role — defense-in-depth.
  // RLS-Policy `stories_own_read` erlaubt jedem `select` auf status='approved',
  // also reicht der anon-key. Service-Role hier wäre overkill und würde
  // jede künftige RLS-Verfeinerung für diese Page wirkungslos machen.
  // Security-Audit M2.
  // Public-Page muss auch ohne Supabase-Config rendern (defensive: leere Liste).
  let rows: StoryRow[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const storiesTable = supabase.from('stories') as any;
    const { data, error } = await storiesTable
      .select('id, pseudonym, prompt_key, body, approved_at')
      .eq('status', 'approved')
      .order('approved_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('[stimmen-list]', fehlerKurz(error));
    }
    rows = (data as StoryRow[]) ?? [];
  } catch (err) {
    console.error('[stimmen-list] supabase unavailable:', fehlerKurz(err));
  }

  // Resonanz nur für eingeloggte Mitglieder laden. Ohne Session verlassen
  // weder Zahlen noch Kommentare den Server.
  const member = await getCurrentMember();
  let resonance: Record<string, StoryResonanceData> = {};
  let lockedUntil: string | null = null;
  if (member && rows.length > 0) {
    try {
      resonance = await loadResonance(
        member,
        rows.map((r) => r.id),
      );
    } catch (err) {
      console.error('[stimmen-resonance]', fehlerKurz(err));
    }
    lockedUntil = canEngage(member) ? null : engageAllowedAt(member).toISOString();
  }

  const satzanfaenge = (
    <div className={styles.anfaenge}>
      <p>
        {SCHREIBEN_OFFEN
          ? 'fünf satzanfänge, du suchst dir einen aus:'
          : 'jeder bericht fängt mit einem von fünf sätzen an:'}
      </p>
      <ul className={styles.prompts} role="list">
        {PROMPT_OPTIONS.map((p) => (
          <li key={p.key}>{p.label}</li>
        ))}
      </ul>
      <Note>
        {SCHREIBEN_OFFEN
          ? `kein feed, kein ranking. mit-glieder können reagieren und kommentieren, ${MACHER} liest jeden kommentar vorher.`
          : 'kein feed, kein ranking. reagieren und kommentieren geht gerade nicht.'}
      </Note>
    </div>
  );

  const berichte = (
    <>
      <ul className={styles.list} role="list" data-wenige={rows.length < 3 || undefined}>
        {rows.map((row, i) => (
          <li key={row.id}>
            <Bericht
              seed={i}
              satzanfang={PROMPT_LABEL[row.prompt_key]}
              text={row.body}
              fuss={
                <>
                  <Absender
                    name={row.pseudonym}
                    datum={
                      row.approved_at
                        ? DATE_LONG.format(new Date(row.approved_at)).toLowerCase()
                        : undefined
                    }
                    zusatz={VOM_CLUB.includes(row.id) ? VOM_CLUB_TEXT : undefined}
                  />
                  <ReportForm
                    was="bericht"
                    id={row.id}
                    turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                  />
                </>
              }
            >
              {member && resonance[row.id] && (
                <StoryResonance
                  storyId={row.id}
                  initial={resonance[row.id]!}
                  lockedUntil={lockedUntil}
                  zugestimmt={zustimmungAmKonto(member.user.app_metadata) !== null}
                />
              )}
            </Bericht>
          </li>
        ))}
      </ul>
      {rows.some((r) => /^alte[rs]?-/.test(r.pseudonym ?? '')) && (
        <Note>
          berichte mit „alter-“, „alte-“ oder „altes-“ vor dem namen stammen von mit-gliedern, die
          ihr konto gelöscht haben. ihr bericht ist stehen geblieben.
        </Note>
      )}
    </>
  );

  return (
    <Page>
      <PageHead
        place="kacheln"
        eyebrow="stimmen"
        title={kopfTitel(rows.length)}
        lead={`mit-glieder schreiben über penisse, den vergleich und was das mit ihnen macht. ${MACHER} vom club liest jeden bericht, bevor er erscheint.`}
        aside={
          <div>
            <Snapshot
              src="/imagery/plakat/promenade.webp"
              ratio="4/5"
              tilt={1.8}
              alt="ein mann sitzt am wasser auf einer bank und tippt in sein handy, von hinten zu sehen. neben ihm wartet sein hund."
            />
            <Note>das foto hat eine ki gemacht.</Note>
          </div>
        }
      />

      {rows.length === 0 ? (
        <Chapter title="hier steht noch kein bericht." aside={satzanfaenge}>
          <p>der club ist jung, und hier erscheint nur, was jemand selbst aufgeschrieben hat.</p>
          {SCHREIBEN_OFFEN && <p>die ersten texte schreibt {MACHER}.</p>}
        </Chapter>
      ) : rows.length < 3 ? (
        <Chapter
          title={rows.length === 1 ? 'ein bericht. bisher.' : 'zwei berichte. bisher.'}
          aside={satzanfaenge}
        >
          {berichte}
        </Chapter>
      ) : (
        <>
          <Wide label="berichte">{berichte}</Wide>
          <Chapter title="womit ein bericht anfängt.">{satzanfaenge}</Chapter>
        </>
      )}

      {member ? (
        <EndLink
          line={
            SCHREIBEN_OFFEN
              ? 'selbst was aufschreiben? such dir einen satzanfang aus, der rest bist du.'
              : 'selbst was aufschreiben geht gerade nicht.'
          }
          href={SCHREIBEN_OFFEN ? '/mit-glied/erfahrungen/neu' : '/mit-glied/eingang'}
          label={SCHREIBEN_OFFEN ? 'bericht schreiben' : 'zur übersicht'}
        />
      ) : (
        <EndLink
          line={
            SCHREIBEN_OFFEN
              ? 'selbst was aufschreiben? das geht als mit-glied, ab dem zweiten tag. du brauchst nur eine mail.'
              : 'selbst was aufschreiben geht gerade nicht. dabei sein schon, du brauchst nur eine mail.'
          }
          href="/mit-glied"
          label="mit-glied werden"
        />
      )}
    </Page>
  );
}

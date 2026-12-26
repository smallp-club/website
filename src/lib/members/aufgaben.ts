/**
 * Was im Admin zu tun ist: Texte mit Krisenwort, gemeldete Berichte und Kommentare und, sobald
 * Schreiben offen ist, alles, was auf eine Entscheidung wartet und erscheinen darf.
 *
 * Erledigt ist, was im Protokoll steht: Meldungen über ihre Kennung in
 * `admin_audit_log.metadata.meldungen`, Texte mit Krisenwort über den Schritt „gelesen“. So zählt
 * nur, was bei der Entscheidung wirklich zu sehen war. Eine Meldung, die in der Zwischenzeit
 * eingeht, bleibt offen.
 *
 * Läuft über die Service-Role. `loadAufgaben` prüft die Rolle deshalb selbst und gibt nur Anzahl
 * und Alter heraus, auch keine Kennung: Die Übersicht nach dem Login ist noch ohne zweiten Faktor
 * zu sehen, und die Kennung eines Berichts steht öffentlich unter „stimmen“. Alles andere hier
 * gehört hinter `requireAdminWithMfa()`.
 */

import 'server-only';
import type { MemberSession } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { StoryCommentRow, StoryReportRow, StoryRow } from '@/lib/supabase/types';
import { MARKE, meldungenAn } from './kommentar-meldung';
import { zustimmungAn } from './zustimmung';
import { fehlerKurz } from '@/lib/fehler';

const INBOX = '/mit-glied/admin/inbox';
/** Flag aus der Vorprüfung, siehe `moderation/check.ts`. */
export const KRISE = 'flag_high:suizid';
/** Mehr Zeilen gibt die Datenbank je Anfrage nicht heraus. */
const SEITE = 1000;

export interface Aufgabe {
  art: 'krise' | 'gemeldet' | 'berichte' | 'kommentare';
  anzahl: number;
  /** Seit wann das Älteste wartet. */
  seit: string;
}

export type Meldung = Pick<StoryReportRow, 'id' | 'reason' | 'reported_at'>;

export interface Gemeldet {
  art: 'story' | 'comment';
  id: string;
  /** Bei einem Bericht dieselbe Kennung, bei einem Kommentar der Bericht darüber. */
  storyId: string;
  pseudonym: string;
  body: string;
  /** Offene Meldungen, älteste zuerst. */
  meldungen: Meldung[];
}

export interface Offen {
  /** Wann der Text einging, bei gemeldeten jede offene Meldung. Älteste zuerst. */
  zeiten: string[];
  /** Abschnitt in der Inbox, in dem der Text steht. */
  abschnitt: 'gemeldet' | 'kommentare' | 'berichte';
  /** Wo sich genau dieser Text entscheiden lässt. Wartende Kommentare stehen nur in der Inbox. */
  ziel?: string;
}

function tabelle(name: 'stories' | 'story_comments' | 'story_reports' | 'admin_audit_log') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createSupabaseServiceClient().from(name) as any;
}

/** Alle Zeilen einer Anfrage, Seite für Seite. `null` heißt: Die Datenbank antwortet nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function alle<T>(was: string, anfrage: () => any): Promise<T[] | null> {
  const zeilen: T[] = [];
  for (let ab = 0; ; ab += SEITE) {
    const { data, error } = await anfrage().range(ab, ab + SEITE - 1);
    if (error) {
      console.error(`[aufgaben-${was}]`, fehlerKurz(error));
      return null;
    }
    zeilen.push(...(data as T[]));
    if (data.length < SEITE) return zeilen;
  }
}

/** Kennungen entschiedener Meldungen und gelesener Texte. `null`: Datenbank antwortet nicht. */
export async function loadErledigt(): Promise<Set<string> | null> {
  const zeilen = await alle<{
    target_id: string;
    metadata: { schritt: string; meldungen?: string[] };
  }>('protokoll', () =>
    tabelle('admin_audit_log')
      .select('target_id, metadata')
      .not('metadata->schritt', 'is', null)
      .order('created_at')
      .order('id'),
  );
  return (
    zeilen &&
    new Set(
      zeilen.flatMap(({ target_id, metadata }) =>
        metadata.schritt === 'gelesen' ? [target_id] : (metadata.meldungen ?? []),
      ),
    )
  );
}

/**
 * Offene Meldungen zu allem, was gerade zu lesen ist. Mit `storyId` nur zu diesem Bericht und den
 * Kommentaren darunter. `null` heißt: Die Datenbank antwortet nicht.
 */
export async function loadGemeldet(storyId?: string): Promise<Gemeldet[] | null> {
  type Bericht = Pick<StoryRow, 'id' | 'pseudonym' | 'body' | 'status'>;
  type Kommentar = Pick<StoryCommentRow, 'id' | 'story_id' | 'pseudonym' | 'body' | 'flags'>;
  const [zeilen, kommentare, erledigt] = await Promise.all([
    alle<Meldung & { story_id: string; stories: Bericht | null }>('meldungen', () => {
      const anfrage = tabelle('story_reports').select(
        'id, story_id, reason, reported_at, stories(id, pseudonym, body, status)',
      );
      return (storyId ? anfrage.eq('story_id', storyId) : anfrage).order('reported_at').order('id');
    }),
    alle<Kommentar & { stories: Pick<StoryRow, 'status'> | null }>('kommentar-meldungen', () => {
      const anfrage = tabelle('story_comments')
        .select('id, story_id, pseudonym, body, flags, stories(status)')
        .eq('status', 'approved')
        .contains('flags', [MARKE]);
      return (storyId ? anfrage.eq('story_id', storyId) : anfrage).order('created_at').order('id');
    }),
    loadErledigt(),
  ]);
  if (!zeilen || !kommentare || !erledigt) return null;

  const jeBericht = new Map<string, Gemeldet>();
  for (const { story_id, stories, id, reason, reported_at } of zeilen) {
    if (stories?.status !== 'approved' || erledigt.has(id)) continue;
    const { pseudonym, body } = stories;
    const eintrag = jeBericht.get(story_id) ?? {
      art: 'story',
      id: story_id,
      storyId: story_id,
      pseudonym,
      body,
      meldungen: [],
    };
    eintrag.meldungen.push({ id, reason, reported_at });
    jeBericht.set(story_id, eintrag);
  }
  const gemeldeteKommentare = kommentare.flatMap((k): Gemeldet[] => {
    const meldungen = meldungenAn(k.flags).filter((m) => !erledigt.has(m.id));
    if (k.stories?.status !== 'approved' || meldungen.length === 0) return [];
    const { id, story_id, pseudonym, body } = k;
    return [{ art: 'comment', id, storyId: story_id, pseudonym, body, meldungen }];
  });
  const wann = (g: Gemeldet) => Date.parse(g.meldungen[0]!.reported_at);
  return [...jeBericht.values(), ...gemeldeteKommentare].sort((a, b) => wann(a) - wann(b));
}

/** Seite des Berichts, bei einem Kommentar gleich an die Stelle, an der er steht. */
export function gemeldetZiel({ art, id, storyId }: Pick<Gemeldet, 'art' | 'id' | 'storyId'>): string {
  return `${INBOX}/${storyId}${art === 'comment' ? `#kommentar-${id}` : ''}`;
}

/** Alles Offene, Dringendes zuerst. `null`: Die Datenbank antwortet nicht. */
export async function loadOffen(): Promise<Array<[Aufgabe['art'], Offen[]]> | null> {
  type Wartend = { id: string; flags: string[] | null; created_at: string };
  const wartende = (name: 'stories' | 'story_comments') =>
    alle<Wartend>(name, () =>
      tabelle(name)
        .select('id, flags, created_at')
        .eq('status', 'pending')
        .order('created_at')
        .order('id'),
    );
  const [berichte, kommentare, gemeldet, erledigt] = await Promise.all([
    wartende('stories'),
    wartende('story_comments'),
    loadGemeldet(),
    loadErledigt(),
  ]);
  if (!berichte || !kommentare || !gemeldet || !erledigt) return null;

  const krise = (t: Wartend) => !!t.flags?.includes(KRISE) && !erledigt.has(t.id);
  const bericht = (t: Wartend): Offen => ({
    zeiten: [t.created_at],
    abschnitt: 'berichte',
    ziel: `${INBOX}/${t.id}`,
  });
  const kommentar = (t: Wartend): Offen => ({ zeiten: [t.created_at], abschnitt: 'kommentare' });

  const liste: Array<[Aufgabe['art'], Offen[]]> = [
    ['krise', [...berichte.filter(krise).map(bericht), ...kommentare.filter(krise).map(kommentar)]],
    [
      'gemeldet',
      gemeldet.map((g) => ({
        zeiten: g.meldungen.map((m) => m.reported_at),
        abschnitt: 'gemeldet',
        ziel: gemeldetZiel(g),
      })),
    ],
  ];
  // Ohne Zustimmung am Text ist nichts zu entscheiden, er lässt sich nicht durchlassen. Dann ist
  // erst die Person dran, die ihn geschrieben hat.
  if (SCHREIBEN_OFFEN) {
    liste.push(
      [
        'berichte',
        berichte.filter((t) => !krise(t) && zustimmungAn('bericht', t.flags)).map(bericht),
      ],
      [
        'kommentare',
        kommentare.filter((t) => !krise(t) && zustimmungAn('resonanz', t.flags)).map(kommentar),
      ],
    );
  }
  return liste.filter(([, zeilen]) => zeilen.length > 0);
}

/**
 * Die Liste für den Zettel. `undefined`: Diese Person ist kein Admin.
 * `null`: Die Datenbank antwortet nicht, das ist etwas anderes als „nichts offen“.
 */
export async function loadAufgaben(session: MemberSession): Promise<Aufgabe[] | null | undefined> {
  if (session.profile.role !== 'admin') return undefined;
  const liste = await loadOffen();
  return (
    liste &&
    liste.map(([art, zeilen]) => ({
      art,
      anzahl: zeilen.length,
      seit: zeilen.map((z) => z.zeiten[0]!).sort()[0]!,
    }))
  );
}

/** Wohin ein Tipp auf den Zettel führt: zum einzelnen Text, sonst zum Abschnitt in der Inbox. */
export async function loadZiel(art: string): Promise<string> {
  const zeilen = (await loadOffen())?.find(([a]) => a === art)?.[1] ?? [];
  if (zeilen.length === 1 && zeilen[0]!.ziel) return zeilen[0]!.ziel;
  const abschnitte = new Set(zeilen.map((z) => z.abschnitt));
  return abschnitte.size === 1 ? `${INBOX}#${[...abschnitte][0]}` : INBOX;
}

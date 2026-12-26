/**
 * Was im Admin zu tun ist: Texte mit Krisenwort, gemeldete Berichte und, sobald Schreiben offen
 * ist, alles, was auf eine Entscheidung wartet.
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
import type { StoryReportRow, StoryRow } from '@/lib/supabase/types';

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
  story: Pick<StoryRow, 'id' | 'pseudonym' | 'body' | 'status'>;
  /** Offene Meldungen, älteste zuerst. */
  meldungen: Meldung[];
}

interface Zeile {
  seit: string;
  /** Abschnitt in der Inbox, in dem der Text steht. */
  abschnitt: 'gemeldet' | 'kommentare' | 'berichte';
  /** Eigene Seite des Berichts. Wartende Kommentare haben keine. */
  storyId?: string;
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
      console.error(`[aufgaben-${was}]`, error);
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

/** Offene Meldungen zu erschienenen Berichten. `null` heißt: Die Datenbank antwortet nicht. */
export async function loadGemeldet(storyId?: string): Promise<Gemeldet[] | null> {
  const [zeilen, erledigt] = await Promise.all([
    alle<Meldung & { story_id: string; stories: Gemeldet['story'] | null }>('meldungen', () => {
      const anfrage = tabelle('story_reports').select(
        'id, story_id, reason, reported_at, stories(id, pseudonym, body, status)',
      );
      return (storyId ? anfrage.eq('story_id', storyId) : anfrage).order('reported_at').order('id');
    }),
    loadErledigt(),
  ]);
  if (!zeilen || !erledigt) return null;

  const jeBericht = new Map<string, Gemeldet>();
  for (const { story_id, stories, id, reason, reported_at } of zeilen) {
    if (stories?.status !== 'approved' || erledigt.has(id)) continue;
    const eintrag = jeBericht.get(story_id) ?? { story: stories, meldungen: [] };
    eintrag.meldungen.push({ id, reason, reported_at });
    jeBericht.set(story_id, eintrag);
  }
  return [...jeBericht.values()];
}

/** Alles Offene, Dringendes zuerst. `null`: Die Datenbank antwortet nicht. */
async function sammle(): Promise<Array<[Aufgabe['art'], Zeile[]]> | null> {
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
  const bericht = (t: Wartend): Zeile => ({
    seit: t.created_at,
    abschnitt: 'berichte',
    storyId: t.id,
  });
  const kommentar = (t: Wartend): Zeile => ({ seit: t.created_at, abschnitt: 'kommentare' });

  const liste: Array<[Aufgabe['art'], Zeile[]]> = [
    ['krise', [...berichte.filter(krise).map(bericht), ...kommentare.filter(krise).map(kommentar)]],
    [
      'gemeldet',
      gemeldet.map(({ story, meldungen }) => ({
        seit: meldungen[0]!.reported_at,
        abschnitt: 'gemeldet',
        storyId: story.id,
      })),
    ],
  ];
  // Solange niemand nach der Zustimmung gefragt wird, darf nichts erscheinen. Dann ist hier auch
  // nichts zu entscheiden.
  if (SCHREIBEN_OFFEN) {
    liste.push(
      ['berichte', berichte.filter((t) => !krise(t)).map(bericht)],
      ['kommentare', kommentare.filter((t) => !krise(t)).map(kommentar)],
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
  const liste = await sammle();
  return (
    liste &&
    liste.map(([art, zeilen]) => ({
      art,
      anzahl: zeilen.length,
      seit: zeilen.map((z) => z.seit).sort()[0]!,
    }))
  );
}

/** Wohin ein Tipp auf den Zettel führt: zum einzelnen Bericht, sonst zum Abschnitt in der Inbox. */
export async function loadZiel(art: string): Promise<string> {
  const zeilen = (await sammle())?.find(([a]) => a === art)?.[1] ?? [];
  if (zeilen.length === 1 && zeilen[0]!.storyId) return `${INBOX}/${zeilen[0]!.storyId}`;
  const abschnitte = new Set(zeilen.map((z) => z.abschnitt));
  return abschnitte.size === 1 ? `${INBOX}#${[...abschnitte][0]}` : INBOX;
}

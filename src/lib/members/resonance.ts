/**
 * Resonanz unter Erfahrungsberichten: Reaktionen + Kommentare.
 *
 * Doktrin (Kethe, 2026-11-14): nur für eingeloggte Mitglieder sichtbar,
 * nutzbar erst 24 h nach Kontoanlage. Kommentare erscheinen erst nach
 * Kethes Freigabe. Alle Lese- und Schreibzugriffe laufen über die
 * Service-Role, weil anon/authenticated auf beide Tabellen keine Rechte
 * haben (Migration 0011). Darum ist DIESE Datei die Zugriffskontrolle:
 * Daten verlassen den Server nur für eine gültige Member-Session.
 */

import 'server-only';
import type { MemberSession } from '@/lib/members/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { ReactionKind } from '@/lib/supabase/types';
import { REACTION_KINDS, type Echo, type StoryResonance } from './resonance-shared';
import { ladeGruende } from './gruende';
import { zustimmungAn } from './zustimmung';
import { fehlerKurz } from '@/lib/fehler';

const ENGAGE_DELAY_MS = 24 * 60 * 60 * 1000;

/** Zeitpunkt, ab dem das Mitglied reagieren und kommentieren darf. */
export function engageAllowedAt(session: MemberSession): Date {
  return new Date(new Date(session.profile.created_at).getTime() + ENGAGE_DELAY_MS);
}

export function canEngage(session: MemberSession): boolean {
  // Onboarding (Pseudonym-Wahl) muss abgeschlossen sein, sonst trägt der
  // Kommentar keinen endgültigen Namen.
  if (!session.profile.onboarding_completed_at) return false;
  return Date.now() >= engageAllowedAt(session).getTime();
}

function emptyResonance(): StoryResonance {
  return { counts: { kenn_ich: 0, danke: 0, regt_an: 0 }, total: 0, mine: null, comments: [] };
}

/**
 * Lädt Reaktionen und sichtbare Kommentare für eine Liste von Berichten.
 * Sichtbar = freigegeben, plus eigene, die noch warten oder nicht durch sind.
 * Gibt nie user_ids anderer Mitglieder heraus.
 */
export async function loadResonance(
  session: MemberSession,
  storyIds: string[]
): Promise<Record<string, StoryResonance>> {
  const result: Record<string, StoryResonance> = {};
  for (const id of storyIds) result[id] = emptyResonance();
  if (storyIds.length === 0) return result;

  const service = createSupabaseServiceClient();
  const userId = session.user.id;
  // userId landet im PostgREST-Filterstring unten: nur echte UUIDs zulassen.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return result;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reactionsTable = service.from('story_reactions') as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;

  const [reactionsRes, commentsRes] = await Promise.all([
    reactionsTable.select('story_id, user_id, kind').in('story_id', storyIds),
    commentsTable
      .select('id, story_id, user_id, pseudonym, body, status, flags, created_at, approved_at')
      .in('story_id', storyIds)
      .or(`status.eq.approved,user_id.eq.${userId}`)
      .order('created_at', { ascending: true }),
  ]);

  if (reactionsRes.error) console.error('[resonance-reactions]', fehlerKurz(reactionsRes.error));
  if (commentsRes.error) console.error('[resonance-comments]', fehlerKurz(commentsRes.error));

  for (const r of (reactionsRes.data ?? []) as Array<{
    story_id: string;
    user_id: string;
    kind: ReactionKind;
  }>) {
    const entry = result[r.story_id];
    if (!entry || !REACTION_KINDS.includes(r.kind)) continue;
    entry.counts[r.kind] += 1;
    entry.total += 1;
    if (r.user_id === userId) entry.mine = r.kind;
  }

  const zeilen = (commentsRes.data ?? []) as Array<{
    id: string;
    story_id: string;
    user_id: string;
    pseudonym: string;
    body: string;
    status: string;
    flags: string[] | null;
    created_at: string;
    approved_at: string | null;
  }>;
  const weg = zeilen.filter((c) => c.status === 'rejected' && c.user_id === userId);
  const gruende = await ladeGruende('comment', weg.map((c) => c.id));

  for (const c of zeilen) {
    const entry = result[c.story_id];
    if (!entry) continue;
    const pending = c.status === 'pending';
    entry.comments.push({
      id: c.id,
      pseudonym: c.pseudonym,
      body: c.body,
      createdAt: c.created_at,
      pending,
      mine: c.user_id === userId,
      ...(pending && !zustimmungAn('resonanz', c.flags) && { ohneZustimmung: true }),
      ...(c.status === 'rejected' && {
        weg: { herunter: c.approved_at !== null, grund: gruende.get(c.id) ?? null },
      }),
    });
  }

  return result;
}

/**
 * Wie viele andere auf eigene Berichte reagiert haben. Die eigene Reaktion und
 * eigene Kommentare zählen nicht mit: „jemand kennt das“ heißt jemand anderes.
 * Berichte ohne Echo fehlen im Ergebnis. Namen, Texte und Zeiten bleiben auf dem
 * Server, bei wenigen Mitgliedern verrät schon die Uhrzeit, wer es war.
 */
export async function loadEcho(
  session: MemberSession,
  storyIds: string[]
): Promise<Record<string, Echo>> {
  const result: Record<string, Echo> = {};
  if (storyIds.length === 0) return result;

  const service = createSupabaseServiceClient();
  const userId = session.user.id;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reactionsTable = service.from('story_reactions') as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;

  const [reactionsRes, commentsRes] = await Promise.all([
    reactionsTable.select('story_id, kind').in('story_id', storyIds).neq('user_id', userId),
    commentsTable
      .select('story_id')
      .in('story_id', storyIds)
      .eq('status', 'approved')
      .neq('user_id', userId),
  ]);

  if (reactionsRes.error) console.error('[echo-reactions]', fehlerKurz(reactionsRes.error));
  if (commentsRes.error) console.error('[echo-comments]', fehlerKurz(commentsRes.error));

  const zaehle = (storyId: string, was: keyof Echo) => {
    const echo = (result[storyId] ??= { kenn_ich: 0, danke: 0, regt_an: 0, comments: 0 });
    echo[was] += 1;
  };
  for (const r of (reactionsRes.data ?? []) as Array<{ story_id: string; kind: ReactionKind }>) {
    if (REACTION_KINDS.includes(r.kind)) zaehle(r.story_id, r.kind);
  }
  for (const c of (commentsRes.data ?? []) as Array<{ story_id: string }>) {
    zaehle(c.story_id, 'comments');
  }
  return result;
}

/**
 * Eigene Berichte lesen. Läuft über die Service-Role, darum ist der Filter auf
 * `user_id` hier die Zugriffskontrolle: Die Kennung kommt immer aus der Session.
 */

import 'server-only';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { StoryRow } from '@/lib/supabase/types';
import { ladeGruende } from './gruende';
import { zustimmungAn } from './zustimmung';
import { fehlerKurz } from '@/lib/fehler';

export type OwnStory = Pick<
  StoryRow,
  'id' | 'pseudonym' | 'prompt_key' | 'status' | 'body' | 'created_at' | 'approved_at'
> & {
  /** Wann zugestimmt wurde. `null` bei Berichten von früher, als wir noch nicht gefragt haben. */
  zugestimmtAm: string | null;
};

const FELDER = 'id, pseudonym, prompt_key, status, body, flags, created_at, approved_at';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ownStories(userId: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stories = createSupabaseServiceClient().from('stories') as any;
  return stories.select(FELDER).eq('user_id', userId);
}

/** Die Vermerke der Moderation bleiben hier. Nach draußen geht nur, wann zugestimmt wurde. */
function eigener({ flags, ...story }: Omit<OwnStory, 'zugestimmtAm'> & { flags: string[] }): OwnStory {
  return { ...story, zugestimmtAm: zustimmungAn('bericht', flags)?.am ?? null };
}

/** Neueste zuerst. `null` heißt: Die Datenbank antwortet nicht, nicht „nichts geschrieben“. */
export async function loadOwnStories(userId: string): Promise<OwnStory[] | null> {
  const { data, error } = await ownStories(userId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    console.error('[own-stories]', fehlerKurz(error));
    return null;
  }
  return ((data ?? []) as Parameters<typeof eigener>[0][]).map(eigener);
}

/** Die Texte eigener Berichte unter „stimmen“, neueste zuerst. `null`: Die Datenbank antwortet nicht. */
export async function ladeErschienene(userId: string): Promise<string[] | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stories = createSupabaseServiceClient().from('stories') as any;
  const { data, error } = await stories
    .select('body')
    .eq('user_id', userId)
    .eq('status', 'approved')
    .order('approved_at', { ascending: false });
  if (error) {
    console.error('[own-stories-erschienen]', fehlerKurz(error));
    return null;
  }
  return ((data ?? []) as { body: string }[]).map((s) => s.body);
}

/**
 * Warum ein eigener Bericht nicht (mehr) zu lesen ist. Nimmt den Bericht aus `loadOwnStory`
 * entgegen, damit niemand den Grund zu fremden Texten liest.
 */
export async function loadGrund(story: OwnStory): Promise<string | null> {
  if (story.status !== 'rejected') return null;
  return (await ladeGruende('story', [story.id])).get(story.id) ?? null;
}

/** Ein eigener Bericht. `null`, wenn es ihn nicht gibt oder er jemand anderem gehört. */
export async function loadOwnStory(userId: string, storyId: string): Promise<OwnStory | null> {
  if (!UUID_RE.test(storyId)) return null;
  const { data, error } = await ownStories(userId).eq('id', storyId).maybeSingle();
  if (error) throw new Error(`[own-story] ${error.message}`);
  return data && eigener(data);
}

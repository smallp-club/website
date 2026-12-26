/**
 * Eigene Berichte lesen. Läuft über die Service-Role, darum ist der Filter auf
 * `user_id` hier die Zugriffskontrolle: Die Kennung kommt immer aus der Session.
 */

import 'server-only';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { StoryRow } from '@/lib/supabase/types';

export type OwnStory = Pick<
  StoryRow,
  'id' | 'pseudonym' | 'prompt_key' | 'status' | 'body' | 'created_at' | 'approved_at'
>;

const FELDER = 'id, pseudonym, prompt_key, status, body, created_at, approved_at';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ownStories(userId: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stories = createSupabaseServiceClient().from('stories') as any;
  return stories.select(FELDER).eq('user_id', userId);
}

/** Neueste zuerst. `null` heißt: Die Datenbank antwortet nicht, nicht „nichts geschrieben“. */
export async function loadOwnStories(userId: string): Promise<OwnStory[] | null> {
  const { data, error } = await ownStories(userId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    console.error('[own-stories]', error);
    return null;
  }
  return (data as OwnStory[] | null) ?? [];
}

/**
 * Warum ein eigener Bericht nicht mehr zu lesen ist, so wie es bei der Entscheidung stand.
 * Nimmt den Bericht aus `loadOwnStory` entgegen, damit niemand den Grund zu fremden Texten liest.
 */
export async function loadHeruntergenommenGrund(story: OwnStory): Promise<string | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const protokoll = createSupabaseServiceClient().from('admin_audit_log') as any;
  const { data, error } = await protokoll
    .select('metadata')
    .eq('target_type', 'story')
    .eq('target_id', story.id)
    .order('created_at', { ascending: false })
    .limit(1);
  if (error) console.error('[own-story-grund]', error);
  const letzter = (data as Array<{ metadata: { schritt?: string; grund?: string } | null }> | null)?.[0];
  // Fehlt der letzte Eintrag, wäre ein Grund von früher der falsche. Dann lieber keiner.
  return letzter?.metadata?.schritt === 'herunter' ? (letzter.metadata.grund ?? null) : null;
}

/** Ein eigener Bericht. `null`, wenn es ihn nicht gibt oder er jemand anderem gehört. */
export async function loadOwnStory(userId: string, storyId: string): Promise<OwnStory | null> {
  if (!UUID_RE.test(storyId)) return null;
  const { data, error } = await ownStories(userId).eq('id', storyId).maybeSingle();
  if (error) throw new Error(`[own-story] ${error.message}`);
  return data as OwnStory | null;
}

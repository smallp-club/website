import 'server-only';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { fehlerKurz } from '@/lib/fehler';

/**
 * Warum Texte abgelehnt oder heruntergenommen sind, so wie es bei der Entscheidung stand. Nur mit
 * Kennungen aufrufen, die der Person selbst gehören: Den Grund liest sonst niemand.
 */
export async function ladeGruende(
  art: 'story' | 'comment',
  ids: string[],
): Promise<Map<string, string>> {
  const gruende = new Map<string, string>();
  if (ids.length === 0) return gruende;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const protokoll = createSupabaseServiceClient().from('admin_audit_log') as any;
  const { data, error } = await protokoll
    .select('target_id, action, metadata')
    .eq('target_type', art)
    .in('target_id', ids)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[gruende]', fehlerKurz(error));
    return gruende;
  }
  // Nur der letzte Eintrag zählt. Steht dort keiner, wäre ein Grund von früher der falsche.
  const gesehen = new Set<string>();
  for (const { target_id, action, metadata } of data as Array<{
    target_id: string;
    action: string;
    metadata: { grund?: unknown } | null;
  }>) {
    if (gesehen.has(target_id)) continue;
    gesehen.add(target_id);
    if (action === 'reject' && typeof metadata?.grund === 'string') {
      gruende.set(target_id, metadata.grund);
    }
  }
  return gruende;
}

'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { hashIp } from '@/lib/hash';
import { getClientIp } from '@/lib/client-ip';
import { consumeRateLimit } from '@/lib/rate-limit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import type { ReportFormState } from './report-types';

/**
 * Bericht melden — anonym, ohne Auth-Pflicht.
 *
 * Schreibt eintrag in `story_reports` (FK auf stories), inkrementiert
 * `stories.reports_count` für Admin-Inbox-Sortierung. Reporter-IP wird
 * gehasht gespeichert (gegen Spam-Reports vom gleichen Browser).
 *
 * Doktrin: MEMBER_SECURITY.md §5 — Report-Knopf unter jedem public-Bericht,
 * geht an Kevin (Audit-Log + spätere Inbox-View). Brand-Voice: kein roter
 * „Melden"-Button, kein Alarm. „danke, wir schauen es uns an."
 */
export async function reportStoryAction(
  _prev: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  const storyId = String(formData.get('story_id') ?? '');
  const reason = String(formData.get('reason') ?? '')
    .trim()
    .slice(0, 500);
  const turnstileToken = String(formData.get('cf-turnstile-response') ?? '');

  // UUID-Format validieren, bevor irgendetwas passiert — verhindert
  // Fehler-basierte Existenz-Orakel auf beliebige Eingaben.
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID_RE.test(storyId)) {
    return {
      status: 'error',
      message: 'das kam nicht an. lad die seite neu und versuch’s nochmal.',
    };
  }

  // 1) Turnstile gegen Bots (Security H4)
  const ip = await getClientIp();
  const turnstileOk = await verifyTurnstileToken({
    token: turnstileToken,
    ip: ip ?? undefined,
  });
  if (!turnstileOk) {
    return { status: 'error', message: 'bot-check fehlgeschlagen. lad die seite neu.' };
  }

  // 2) Rate-Limit pro IP (Security H4): 10 Reports/Tag — verhindert
  //    Admin-Inbox-Flooding. Wenn IP nicht ermittelbar: hart abbrechen
  //    in prod, weil Bypass-Risiko zu groß.
  const ipHash = ip ? hashIp(ip) : null;
  if (!ipHash) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[report] no client ip in prod — abort');
      return { status: 'error', message: 'klappt gerade nicht. probier es später nochmal.' };
    }
  } else {
    const limit = await consumeRateLimit('report_per_ip', ipHash);
    if (!limit.success) {
      return {
        status: 'error',
        message: 'zu viele meldungen von dir. morgen wieder.',
      };
    }
  }

  const service = createSupabaseServiceClient();

  // 3) Nur approved (öffentlich sichtbare) Stories sind meldbar. Verhindert
  //    Manipulation von pending/rejected Berichten und gibt für alles andere
  //    dieselbe stille „success"-Antwort (kein Existenz-Orakel).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { data: story, error: storyError } = await storiesTable
    .select('id')
    .eq('id', storyId)
    .eq('status', 'approved')
    .maybeSingle();
  if (storyError) {
    console.error('[report-story]', storyError);
    return { status: 'error', message: 'klappt gerade nicht. probier es später nochmal.' };
  }
  if (!story) {
    return { status: 'success' };
  }

  // 4) Report-Eintrag schreiben. Unique-Index (story_id, reporter_ip_hash)
  //    aus Migration 0007 verhindert Doppel-Reports vom gleichen Browser —
  //    Conflict-Code 23505: siehe `nachtragen`.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reportsTable = service.from('story_reports') as any;
  const { error: insertError } = await reportsTable.insert({
    story_id: storyId,
    reporter_ip_hash: ipHash,
    reason: reason || null,
  });

  if (insertError) {
    if (insertError.code === '23505') {
      // Doppel-Report: kein Inkrement, aber ein neuer Grund darf nicht verloren gehen.
      if (await nachtragen(reportsTable, storyId, ipHash!, reason)) return { status: 'success' };
    }
    console.error('[report-insert]', insertError);
    return { status: 'error', message: 'klappt gerade nicht. probier es später nochmal.' };
  }

  // 5) reports_count atomar hochzählen (RPC, Migration 0008) — kein Lost-Update
  //    bei parallelen Reports. Zählt nur für approved Stories.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: rpcError } = await (service.rpc as any)('increment_report_count', {
    p_story_id: storyId,
  });
  if (rpcError) {
    console.error('[report-increment]', rpcError);
  }

  revalidatePath('/mit-glied/admin/inbox');
  revalidatePath('/mit-glied/admin/inbox/' + storyId);

  return { status: 'success' };
}

/**
 * Vom selben Anschluss gibt es schon eine Meldung zu diesem Bericht. Steht jetzt etwas Neues drin,
 * kommt es dazu, und die Meldung bekommt eine neue Kennung: Damit zählt sie im Admin wieder als
 * offen, auch wenn die alte schon entschieden war. Ohne neuen Grund bleibt alles, wie es ist.
 */
async function nachtragen(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  reportsTable: any,
  storyId: string,
  ipHash: string,
  reason: string,
): Promise<boolean> {
  if (!reason) return true;
  const { data: alt, error } = await reportsTable
    .select('id, reason')
    .eq('story_id', storyId)
    .eq('reporter_ip_hash', ipHash)
    .maybeSingle();
  if (error || !alt) return false;
  if (alt.reason?.startsWith(reason)) return true;
  const { error: updateError } = await reportsTable
    .update({
      id: randomUUID(),
      reported_at: new Date().toISOString(),
      reason: alt.reason ? `${reason} (davor: ${alt.reason})`.slice(0, 500) : reason,
    })
    .eq('id', alt.id);
  if (updateError) console.error('[report-nachtrag]', updateError);
  return !updateError;
}

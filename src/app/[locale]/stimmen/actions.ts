'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { getCurrentMember } from '@/lib/members/auth';
import { alsListe, mitMeldung } from '@/lib/members/kommentar-meldung';
import { hashIp } from '@/lib/hash';
import { getClientIp } from '@/lib/client-ip';
import { consumeRateLimit } from '@/lib/rate-limit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import type { ReportFormState } from './report-types';
import { fehlerKurz } from '@/lib/fehler';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VERSUCHE = 3;

const NICHT_ANGEKOMMEN: ReportFormState = {
  status: 'error',
  message: 'das kam nicht an. lad die seite neu und versuch’s nochmal.',
};
const KLAPPT_NICHT: ReportFormState = {
  status: 'error',
  message: 'klappt gerade nicht. probier es später nochmal.',
};
const ZU_VIELE: ReportFormState = {
  status: 'error',
  message: 'zu viele meldungen von dir. morgen wieder.',
};

/** Freiwillig, höchstens 500 Zeichen. Alles, was kein Text ist, zählt als leer. */
function grundAus(formData: FormData): string {
  const grund = formData.get('reason');
  return typeof grund === 'string' ? grund.trim().slice(0, 500) : '';
}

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
  const reason = grundAus(formData);
  const turnstileToken = String(formData.get('cf-turnstile-response') ?? '');

  // UUID-Format validieren, bevor irgendetwas passiert — verhindert
  // Fehler-basierte Existenz-Orakel auf beliebige Eingaben.
  if (!UUID_RE.test(storyId)) return NICHT_ANGEKOMMEN;

  // 1) Turnstile gegen Bots (Security H4)
  const ip = await getClientIp();
  const turnstileOk = await verifyTurnstileToken({
    token: turnstileToken,
    ip: ip ?? undefined,
  });
  if (!turnstileOk) {
    return { status: 'error', message: 'der bot-check klemmt, deine meldung ist noch nicht bei uns. lad die seite neu und probier es nochmal. klappt es nicht, schreib an hello@smallp.club.' };
  }

  // 2) Rate-Limit pro IP (Security H4): 10 Reports/Tag — verhindert
  //    Admin-Inbox-Flooding. Wenn IP nicht ermittelbar: hart abbrechen
  //    in prod, weil Bypass-Risiko zu groß.
  const ipHash = ip ? hashIp(ip) : null;
  if (!ipHash) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[report] no client ip in prod — abort');
      return KLAPPT_NICHT;
    }
  } else {
    const limit = await consumeRateLimit('report_per_ip', ipHash);
    if (!limit.success) return ZU_VIELE;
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
    console.error('[report-story]', fehlerKurz(storyError));
    return KLAPPT_NICHT;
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
    console.error('[report-insert]', fehlerKurz(insertError));
    return KLAPPT_NICHT;
  }

  // 5) reports_count atomar hochzählen (RPC, Migration 0008) — kein Lost-Update
  //    bei parallelen Reports. Zählt nur für approved Stories.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: rpcError } = await (service.rpc as any)('increment_report_count', {
    p_story_id: storyId,
  });
  if (rpcError) {
    console.error('[report-increment]', fehlerKurz(rpcError));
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
  if (updateError) console.error('[report-nachtrag]', fehlerKurz(updateError));
  return !updateError;
}

/**
 * Einen Kommentar melden. Kommentare sehen nur Mit-glieder, also braucht es den Login, und die
 * Bremse zählt je Konto. Wer gemeldet hat, wird nicht gespeichert.
 */
export async function reportCommentAction(
  _prev: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  const id = String(formData.get('comment_id') ?? '');
  if (!UUID_RE.test(id)) return NICHT_ANGEKOMMEN;

  const session = await getCurrentMember();
  if (!session) {
    return {
      status: 'error',
      message: 'du bist nicht mehr eingeloggt. hol dir unter mit-glied einen neuen link.',
    };
  }
  const limit = await consumeRateLimit('comment_report_per_user', session.user.id);
  if (!limit.success) return ZU_VIELE;

  const grund = grundAus(formData);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const kommentare = () => createSupabaseServiceClient().from('story_comments') as any;
  for (let i = 0; i < VERSUCHE; i++) {
    const { data, error } = await kommentare()
      .select('user_id, flags')
      .eq('id', id)
      .eq('status', 'approved')
      .maybeSingle();
    if (error) {
      console.error('[report-comment]', error.code, error.message);
      return KLAPPT_NICHT;
    }
    // Wie bei Berichten: Ob es ihn nicht gibt oder ob er noch wartet, verrät die Antwort nicht.
    if (!data) return { status: 'success' };
    if (data.user_id === session.user.id) {
      return {
        status: 'error',
        message: 'der kommentar ist von dir. den kannst du einfach löschen.',
      };
    }

    // Nur schreiben, wenn nichts dazukam. Sonst ginge eine Meldung verloren, die gerade eingeht.
    const flags: string[] = data.flags ?? [];
    const { data: geschrieben, error: schreibFehler } = await kommentare()
      .update({ flags: mitMeldung(flags, grund) })
      .eq('id', id)
      .eq('status', 'approved')
      .containedBy('flags', alsListe(flags))
      .select('id');
    if (schreibFehler) {
      console.error('[report-comment]', schreibFehler.code);
      return KLAPPT_NICHT;
    }
    if (geschrieben?.length) {
      revalidatePath('/mit-glied/admin/inbox', 'layout');
      return { status: 'success' };
    }
  }
  return KLAPPT_NICHT;
}

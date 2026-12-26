'use server';

import { refresh, revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { getCurrentMember } from '@/lib/members/auth';
import { meldeKrise } from '@/lib/members/clubmail';
import { consumeRateLimit } from '@/lib/rate-limit';
import { gestoppt, hasSuicideFlag, moderateStory } from '@/lib/members/moderation/check';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { canEngage } from '@/lib/members/resonance';
import { REAGIEREN_ZU, SCHREIBEN_OFFEN, SCHREIBEN_ZU } from '@/lib/members/schreiben';
import { COMMENT_MAX, COMMENT_MIN, REACTION_KINDS } from '@/lib/members/resonance-shared';
import {
  angabenAus,
  neueZustimmung,
  pruefeAngaben,
  vermerk,
  zustimmungAmKonto,
  type Angaben,
} from '@/lib/members/zustimmung';
import { schreibeAnsKonto, stimmtNochZu } from '@/lib/members/zustimmung-konto';
import type { ReactionKind } from '@/lib/supabase/types';
import type { CommentFormState, LoeschErgebnis, ReactionResult } from './resonance-types';
import { fehlerKurz } from '@/lib/fehler';

/**
 * Reaktionen + Kommentare unter freigegebenen Berichten.
 *
 * Jede Action prüft selbst: Member-Session, 24h seit Kontoanlage,
 * Rate-Limit, Bericht ist approved. Schreiben nur über Service-Role,
 * user_id und pseudonym kommen ausschließlich aus der Session.
 *
 * Gespeichert wird nur mit Zustimmung am Konto. Beim ersten Mal kommt sie mit demselben Aufruf und
 * steht am Konto, bevor der Kommentar oder die Reaktion gespeichert wird. Geht sie im selben
 * Moment in einem zweiten Tab zurück, kommt das Gespeicherte gleich wieder weg. Zurücknehmen und
 * löschen geht immer, auch ohne Zustimmung und mit geschlossenem Schalter.
 */

const KLAPPT_NICHT = 'klappt gerade nicht. probier es später nochmal.';
const ZURUECKGENOMMEN =
  'du hast deine zustimmung gerade zurückgenommen, deshalb haben wir das nicht gespeichert.';
const AUSGELOGGT = 'du bist nicht mehr eingeloggt. hol dir unter mit-glied einen neuen link.';
const PENDING_MESSAGE = 'dein letzter kommentar wartet noch. danach geht der nächste.';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function isApprovedStory(service: any, storyId: string): Promise<boolean> {
  const { data } = await service
    .from('stories')
    .select('id')
    .eq('id', storyId)
    .eq('status', 'approved')
    .maybeSingle();
  return Boolean(data);
}

export async function toggleReactionAction(
  storyId: string,
  kind: ReactionKind,
  angaben?: Angaben,
): Promise<ReactionResult> {
  if (!UUID_RE.test(storyId) || !REACTION_KINDS.includes(kind)) {
    return { ok: false, message: 'das hat nicht geklappt.' };
  }

  const session = await getCurrentMember();
  if (!session) return { ok: false, message: AUSGELOGGT };
  if (!canEngage(session)) {
    return { ok: false, message: 'reagieren geht 24 stunden nach deiner anmeldung.' };
  }

  const limit = await consumeRateLimit('reaction_per_user', session.user.id);
  if (!limit.success) return { ok: false, message: 'kurz durchatmen. gleich wieder.' };

  const service = createSupabaseServiceClient();
  if (!(await isApprovedStory(service, storyId))) {
    return { ok: false, message: 'das hat nicht geklappt.' };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reactions = service.from('story_reactions') as any;
  const { data: existing } = await reactions
    .select('kind')
    .eq('story_id', storyId)
    .eq('user_id', session.user.id)
    .maybeSingle();

  // Wer gerade zugestimmt hat, will den Zettel dranheften, auch wenn er aus einem zweiten Tab
  // schon klebt. Ohne das würde das Ja ihn abreißen.
  const removing = existing?.kind === kind && !angaben;
  if (!SCHREIBEN_OFFEN && !removing) return { ok: false, message: REAGIEREN_ZU };

  if (!removing && !zustimmungAmKonto(session.user.app_metadata)) {
    if (!angaben) return { ok: false, frage: true };
    const fehler = pruefeAngaben('resonanz', angaben);
    if (fehler) return { ok: false, frage: true, zustimmung: fehler };
    if (!(await schreibeAnsKonto(session.user.id, neueZustimmung('resonanz')))) {
      return { ok: false, message: KLAPPT_NICHT };
    }
    // Die anderen Berichte auf der Seite sollen nicht noch einmal fragen.
    refresh();
  }

  const { error } = removing
    ? await reactions.delete().eq('story_id', storyId).eq('user_id', session.user.id)
    : await reactions.upsert(
        { story_id: storyId, user_id: session.user.id, kind },
        { onConflict: 'story_id,user_id' },
      );

  if (error) {
    console.error('[reaction-toggle]', fehlerKurz(error));
    return { ok: false, message: KLAPPT_NICHT };
  }
  if (!removing) {
    const gilt = await stimmtNochZu(session.user.id);
    if (!gilt) {
      await reactions.delete().eq('story_id', storyId).eq('user_id', session.user.id);
      refresh();
      return { ok: false, message: gilt === null ? KLAPPT_NICHT : ZURUECKGENOMMEN };
    }
  }

  // Frische Zählung zurückgeben, damit der Client nicht raten muss.
  const { data: rows } = await reactions.select('kind').eq('story_id', storyId);
  const counts: Record<ReactionKind, number> = { kenn_ich: 0, danke: 0, regt_an: 0 };
  for (const r of (rows ?? []) as Array<{ kind: ReactionKind }>) {
    if (REACTION_KINDS.includes(r.kind)) counts[r.kind] += 1;
  }
  const total = counts.kenn_ich + counts.danke + counts.regt_an;

  return { ok: true, counts, total, mine: removing ? null : kind };
}

export async function submitCommentAction(
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  if (!SCHREIBEN_OFFEN) return { status: 'error', message: SCHREIBEN_ZU };

  const storyId = String(formData.get('story_id') ?? '');
  const body = String(formData.get('body') ?? '').trim();

  if (!UUID_RE.test(storyId))
    return {
      status: 'error',
      message: 'das kam nicht an. lad die seite neu und versuch’s nochmal.',
    };

  const session = await getCurrentMember();
  if (!session) return { status: 'error', message: AUSGELOGGT };
  if (!canEngage(session)) {
    return { status: 'error', message: 'kommentieren geht 24 stunden nach deiner anmeldung.' };
  }

  const amKonto = zustimmungAmKonto(session.user.app_metadata);
  const zustimmung =
    (!amKonto && pruefeAngaben('resonanz', angabenAus(formData))) || undefined;

  if (body.length < COMMENT_MIN) {
    return { status: 'error', message: 'schreib wenigstens ein paar worte.', zustimmung };
  }
  if (body.length > COMMENT_MAX) {
    return { status: 'error', message: `höchstens ${COMMENT_MAX} zeichen.`, zustimmung };
  }
  if (zustimmung) return { status: 'error', zustimmung };

  const limit = await consumeRateLimit('comment_per_user', session.user.id);
  if (!limit.success) {
    return { status: 'error', message: 'du hast heute genug kommentiert. morgen wieder.' };
  }

  const moderation = moderateStory(body);
  if (moderation.hardReject) {
    // Nur dass es einen Treffer gab, nie welchen: Protokolle liegen außerhalb der Datenbank.
    console.warn('[comment-submit] hard-reject');
    return {
      status: 'error',
      message: gestoppt('kommentar'),
    };
  }

  const service = createSupabaseServiceClient();
  if (!(await isApprovedStory(service, storyId))) {
    return { status: 'error', message: 'das hat nicht geklappt.' };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const comments = service.from('story_comments') as any;

  // Ein wartender Kommentar pro Mitglied und Bericht. Der Unique-Index aus
  // Migration 0012 fängt zusätzlich gleichzeitige Anfragen ab (23505 unten).
  const { data: waiting } = await comments
    .select('id')
    .eq('story_id', storyId)
    .eq('user_id', session.user.id)
    .eq('status', 'pending')
    .limit(1);
  if (waiting && waiting.length > 0) {
    return { status: 'error', message: PENDING_MESSAGE };
  }

  const gilt = amKonto ?? neueZustimmung('resonanz');
  if (!amKonto) {
    if (!(await schreibeAnsKonto(session.user.id, gilt))) {
      return { status: 'error', message: KLAPPT_NICHT };
    }
    refresh();
  }

  const { data: inserted, error } = await comments
    .insert({
      story_id: storyId,
      user_id: session.user.id,
      pseudonym: session.profile.pseudonym,
      body,
      status: 'pending',
      flags: [...moderation.flags, vermerk(gilt)],
    })
    .select('id, pseudonym, body, created_at')
    .single();

  if (error?.code === '23505') {
    return { status: 'error', message: PENDING_MESSAGE };
  }
  if (error || !inserted) {
    // Ohne `details`: Darin kann die ganze Zeile stehen, also auch der Text.
    console.error('[comment-submit]', error?.code, error?.message);
    return { status: 'error', message: KLAPPT_NICHT };
  }
  const giltNoch = await stimmtNochZu(session.user.id);
  if (!giltNoch) {
    await comments.delete().eq('id', inserted.id).eq('user_id', session.user.id);
    refresh();
    return { status: 'error', message: giltNoch === null ? KLAPPT_NICHT : ZURUECKGENOMMEN };
  }

  revalidatePath('/mit-glied/admin/inbox');

  const krise = hasSuicideFlag(moderation.flags);
  if (krise) after(() => meldeKrise('kommentar'));

  return {
    status: 'success',
    comment: {
      id: inserted.id,
      pseudonym: inserted.pseudonym,
      body: inserted.body,
      createdAt: inserted.created_at,
      pending: true,
      mine: true,
    },
    showSuicideStrip: krise,
  };
}

/** Löscht einen eigenen Kommentar, egal in welchem Stand. Fremde gibt es hier nicht. */
export async function deleteCommentAction(commentId: string): Promise<LoeschErgebnis> {
  const session = await getCurrentMember();
  if (!session) return { ok: false, message: AUSGELOGGT };
  if (typeof commentId !== 'string' || !UUID_RE.test(commentId)) {
    return {
      ok: false,
      message: 'das hat nicht geklappt. lad die seite neu und probier es nochmal.',
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (createSupabaseServiceClient().from('story_comments') as any)
    .delete()
    .eq('id', commentId)
    .eq('user_id', session.user.id);
  if (error) {
    console.error('[comment-delete]', fehlerKurz(error));
    return {
      ok: false,
      message:
        'das löschen hat nicht geklappt. probier es nochmal oder schreib uns an hello@smallp.club.',
    };
  }

  // War er schon weg, zum Beispiel aus einem zweiten Tab, ist das Ziel auch erreicht.
  revalidatePath('/', 'layout');
  return { ok: true };
}

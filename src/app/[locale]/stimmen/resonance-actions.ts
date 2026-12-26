'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentMember } from '@/lib/members/auth';
import { consumeRateLimit } from '@/lib/rate-limit';
import { hasSuicideFlag, moderateStory } from '@/lib/members/moderation/check';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { canEngage } from '@/lib/members/resonance';
import { REAGIEREN_ZU, SCHREIBEN_OFFEN, SCHREIBEN_ZU } from '@/lib/members/schreiben';
import { COMMENT_MAX, COMMENT_MIN, REACTION_KINDS } from '@/lib/members/resonance-shared';
import type { ReactionKind } from '@/lib/supabase/types';
import type { CommentFormState, ReactionResult } from './resonance-types';

/**
 * Reaktionen + Kommentare unter freigegebenen Berichten.
 *
 * Jede Action prüft selbst: Member-Session, 24h seit Kontoanlage,
 * Rate-Limit, Bericht ist approved. Schreiben nur über Service-Role,
 * user_id und pseudonym kommen ausschließlich aus der Session.
 */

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
): Promise<ReactionResult> {
  if (!UUID_RE.test(storyId) || !REACTION_KINDS.includes(kind)) {
    return { ok: false, message: 'das hat nicht geklappt.' };
  }

  const session = await getCurrentMember();
  if (!session)
    return {
      ok: false,
      message: 'du bist nicht mehr eingeloggt. hol dir unter mit-glied einen neuen link.',
    };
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

  const removing = existing?.kind === kind;
  if (!SCHREIBEN_OFFEN && !removing) return { ok: false, message: REAGIEREN_ZU };

  const { error } = removing
    ? await reactions.delete().eq('story_id', storyId).eq('user_id', session.user.id)
    : await reactions.upsert(
        { story_id: storyId, user_id: session.user.id, kind },
        { onConflict: 'story_id,user_id' },
      );

  if (error) {
    console.error('[reaction-toggle]', error);
    return { ok: false, message: 'klappt gerade nicht. probier es später nochmal.' };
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
  if (!session)
    return {
      status: 'error',
      message: 'du bist nicht mehr eingeloggt. hol dir unter mit-glied einen neuen link.',
    };
  if (!canEngage(session)) {
    return { status: 'error', message: 'kommentieren geht 24 stunden nach deiner anmeldung.' };
  }

  if (body.length < COMMENT_MIN) {
    return { status: 'error', message: 'schreib wenigstens ein paar worte.' };
  }
  if (body.length > COMMENT_MAX) {
    return { status: 'error', message: `höchstens ${COMMENT_MAX} zeichen.` };
  }

  const limit = await consumeRateLimit('comment_per_user', session.user.id);
  if (!limit.success) {
    return { status: 'error', message: 'du hast heute genug kommentiert. morgen wieder.' };
  }

  const moderation = moderateStory(body);
  if (moderation.hardReject) {
    console.warn('[comment-submit] hard-reject:', moderation.hardRejectMatch);
    return {
      status: 'error',
      message:
        'dein kommentar ist in unserer automatischen prüfung hängen geblieben. war das ein irrtum, schick ihn uns an hello@smallp.club.',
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

  const { data: inserted, error } = await comments
    .insert({
      story_id: storyId,
      user_id: session.user.id,
      pseudonym: session.profile.pseudonym,
      body,
      status: 'pending',
      flags: moderation.flags,
    })
    .select('id, pseudonym, body, created_at')
    .single();

  if (error?.code === '23505') {
    return { status: 'error', message: PENDING_MESSAGE };
  }
  if (error || !inserted) {
    console.error('[comment-submit]', error);
    return { status: 'error', message: 'klappt gerade nicht. probier es später nochmal.' };
  }

  revalidatePath('/mit-glied/admin/inbox');

  return {
    status: 'success',
    comment: {
      id: inserted.id,
      pseudonym: inserted.pseudonym,
      body: inserted.body,
      createdAt: inserted.created_at,
      pending: true,
    },
    showSuicideStrip: hasSuicideFlag(moderation.flags),
  };
}

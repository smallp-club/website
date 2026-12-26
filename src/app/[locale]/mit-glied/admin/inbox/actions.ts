'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { loadGemeldet } from '@/lib/members/aufgaben';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { Schritt } from '../_components/protokoll';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Approve oder Reject eines Berichts.
 *
 * Beide Aktionen schreiben einen Eintrag in `admin_audit_log`. Approve setzt
 * zusätzlich `approved_at` und `approved_by` — der Bericht erscheint dann
 * auf `/stimmen` (Public-Wall kommt als eigener Sub-Bau).
 *
 * Freigeben geht nur, solange `SCHREIBEN_OFFEN` gilt: Ohne Zustimmung darf kein Text erscheinen.
 *
 * Re-Auth-Check (TOTP) kommt mit der Admin-Foundation-Phase. Dieser Stub
 * geht davon aus, dass der Admin-Account schon Role 'admin' hat.
 */

export async function approveStoryAction(formData: FormData): Promise<void> {
  const storyId = String(formData.get('story_id') ?? '');
  if (!storyId || !SCHREIBEN_OFFEN) return;

  const session = await requireAdminWithMfa();
  const service = createSupabaseServiceClient();
  const now = new Date().toISOString();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { data: updated, error } = await storiesTable
    .update({
      status: 'approved',
      approved_at: now,
      approved_by: session.user.id,
    })
    .eq('id', storyId)
    .eq('status', 'pending')
    .select('id');

  if (error) {
    console.error('[admin-approve]', error);
    return;
  }
  // Inzwischen anders entschieden, zum Beispiel in einem zweiten Tab: nichts überschreiben.
  if (!updated?.length) return;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  await auditTable.insert({
    admin_id: session.user.id,
    action: 'approve',
    target_type: 'story',
    target_id: storyId,
  });

  revalidatePath('/mit-glied/admin/inbox');
  revalidatePath('/mit-glied/admin/inbox/' + storyId);
  revalidatePath('/stimmen');
}

export async function rejectStoryAction(formData: FormData): Promise<void> {
  const storyId = String(formData.get('story_id') ?? '');
  if (!storyId) return;

  const session = await requireAdminWithMfa();
  const service = createSupabaseServiceClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { data: updated, error } = await storiesTable
    .update({ status: 'rejected' })
    .eq('id', storyId)
    .eq('status', 'pending')
    .select('id');

  if (error) {
    console.error('[admin-reject]', error);
    return;
  }
  // Erschienenes nimmt nur `takeDownAction` herunter, mit Grund.
  if (!updated?.length) return;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  await auditTable.insert({
    admin_id: session.user.id,
    action: 'reject',
    target_type: 'story',
    target_id: storyId,
  });

  revalidatePath('/mit-glied/admin/inbox');
  revalidatePath('/mit-glied/admin/inbox/' + storyId);
}

/**
 * Kommentar-Freigabe (vormoderiert, Entscheidung Kethe 2026-11-14).
 * Freigegebene Kommentare erscheinen auf /stimmen, aber nur für Mitglieder.
 */
async function decideComment(formData: FormData, decision: 'approve' | 'reject') {
  const commentId = String(formData.get('comment_id') ?? '');
  if (!UUID_RE.test(commentId)) return;
  if (decision === 'approve' && !SCHREIBEN_OFFEN) return;

  const session = await requireAdminWithMfa();
  const service = createSupabaseServiceClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;
  const { data: updated, error } = await commentsTable
    .update(
      decision === 'approve'
        ? { status: 'approved', approved_at: new Date().toISOString(), approved_by: session.user.id }
        : { status: 'rejected' }
    )
    .eq('id', commentId)
    .eq('status', 'pending')
    .select('id');

  if (error) {
    console.error(`[admin-comment-${decision}]`, error);
    return;
  }
  // Schon entschieden oder unbekannt: kein Audit-Eintrag für etwas, das nicht passiert ist.
  if (!Array.isArray(updated) || updated.length === 0) return;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  await auditTable.insert({
    admin_id: session.user.id,
    action: decision,
    target_type: 'comment',
    target_id: commentId,
  });

  revalidatePath('/mit-glied/admin/inbox');
  revalidatePath('/stimmen');
}

export async function approveCommentAction(formData: FormData): Promise<void> {
  await decideComment(formData, 'approve');
}

export async function rejectCommentAction(formData: FormData): Promise<void> {
  await decideComment(formData, 'reject');
}

/** Bei welchem Stand ein Schritt gilt, und welcher danach gilt. Ohne `nach` ändert sich keiner. */
const WECHSEL: Record<Schritt, { von: string; nach?: string }> = {
  herunter: { von: 'approved', nach: 'rejected' },
  wieder: { von: 'rejected', nach: 'approved' },
  bleibt: { von: 'approved' },
  gelesen: { von: 'pending' },
};

/**
 * Alles außer durchlassen und ablehnen: Erschienenes herunternehmen oder wieder zeigen, gemeldete
 * Berichte stehen lassen, wartende Texte mit Krisenwort als gelesen abhaken. Nichts davon löscht.
 *
 * `meldung` sind die Meldungen, die auf der Seite zu sehen waren. Nur sie gelten danach als
 * erledigt, siehe `lib/members/aufgaben.ts`.
 */
async function moderiere(formData: FormData, schritt: Schritt): Promise<void> {
  const session = await requireAdminWithMfa();

  const art = formData.get('art') === 'comment' ? 'comment' : 'story';
  const id = String(formData.get('id') ?? '');
  const storyId = art === 'story' ? id : String(formData.get('story_id') ?? '');
  if (!UUID_RE.test(id) || !UUID_RE.test(storyId)) return;
  if (schritt === 'bleibt' && art !== 'story') return;

  // Wartende Kommentare stehen nur in der Inbox, alles andere auf der Seite des Berichts.
  const inbox = '/mit-glied/admin/inbox';
  const seite = schritt === 'gelesen' && art === 'comment' ? inbox : `${inbox}/${storyId}`;
  const grund = String(formData.get('grund') ?? '').trim().slice(0, 500);
  if (schritt === 'herunter' && !grund) redirect(`${seite}?fehler=grund`);

  const service = createSupabaseServiceClient();
  const meldungen = await eigeneMeldungen(formData, storyId);
  if (!meldungen) redirect(`${seite}?fehler=datenbank`);
  if (schritt === 'bleibt' && meldungen.length === 0) redirect(seite);

  const { von, nach } = WECHSEL[schritt];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const texte = service.from(art === 'story' ? 'stories' : 'story_comments') as any;
  let anfrage = (nach ? texte.update({ status: nach }) : texte.select('id'))
    .eq('id', id)
    .eq('status', von);
  // Zurück darf nur, was schon einmal erschienen war. Sonst wäre das ein Weg an der Freigabe vorbei.
  if (schritt === 'wieder') anfrage = anfrage.not('approved_at', 'is', null);
  if (art === 'comment') anfrage = anfrage.eq('story_id', storyId);
  const { data, error } = await (nach ? anfrage.select('id') : anfrage);
  if (error) {
    console.error(`[admin-${schritt}]`, error);
    redirect(`${seite}?fehler=datenbank`);
  }
  // Inzwischen anders entschieden, zum Beispiel in einem zweiten Tab: Die Seite zeigt den neuen Stand.
  if (!data?.length) redirect(seite);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: protokollError } = await (service.from('admin_audit_log') as any).insert({
    admin_id: session.user.id,
    action: schritt === 'herunter' ? 'reject' : 'approve',
    target_type: art,
    target_id: id,
    metadata: {
      schritt,
      ...(schritt === 'herunter' && { grund }),
      ...(meldungen.length > 0 && { meldungen }),
    },
  });
  if (protokollError) {
    console.error(`[admin-${schritt}-protokoll]`, protokollError);
    redirect(`${seite}?fehler=${nach ? 'protokoll' : 'datenbank'}`);
  }

  revalidatePath('/', 'layout');
  redirect(seite);
}

/** Nur Meldungen, die es gibt und die zu diesem Bericht gehören. `null`: Datenbank antwortet nicht. */
async function eigeneMeldungen(formData: FormData, storyId: string): Promise<string[] | null> {
  const gesehen = new Set(formData.getAll('meldung').map(String));
  if (gesehen.size === 0) return [];
  // Alle Kennungen in der Anfrage würden bei einer Meldewelle zu lang. Also hier vergleichen.
  const gemeldet = await loadGemeldet(storyId);
  return (
    gemeldet &&
    gemeldet.flatMap(({ meldungen }) => meldungen.map((m) => m.id)).filter((id) => gesehen.has(id))
  );
}

export async function takeDownAction(formData: FormData): Promise<void> {
  await moderiere(formData, 'herunter');
}

export async function restoreAction(formData: FormData): Promise<void> {
  await moderiere(formData, 'wieder');
}

export async function keepAction(formData: FormData): Promise<void> {
  await moderiere(formData, 'bleibt');
}

export async function readAction(formData: FormData): Promise<void> {
  await moderiere(formData, 'gelesen');
}

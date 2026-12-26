'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { VOM_CLUB } from '@/content/macher';
import { loadGemeldet } from '@/lib/members/aufgaben';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { zustimmungAn, type ZustimmungsArt } from '@/lib/members/zustimmung';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { Schritt } from '../_components/protokoll';
import { fehlerKurz } from '@/lib/fehler';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Einen Bericht durchlassen. Alles andere entscheidet `moderiere`.
 *
 * Schreibt einen Eintrag in `admin_audit_log` und setzt `approved_at` und `approved_by`. Der
 * Bericht erscheint dann auf `/stimmen`.
 *
 * Freigeben geht nur, solange `SCHREIBEN_OFFEN` gilt, und nur mit Zustimmung am Text selbst.
 *
 * Re-Auth-Check (TOTP) kommt mit der Admin-Foundation-Phase. Dieser Stub
 * geht davon aus, dass der Admin-Account schon Role 'admin' hat.
 */

export async function approveStoryAction(formData: FormData): Promise<void> {
  const storyId = String(formData.get('story_id') ?? '');
  if (!UUID_RE.test(storyId) || !SCHREIBEN_OFFEN) return;

  const session = await requireAdminWithMfa();
  // Ein Grund und „durchlassen“ passen nicht zusammen. Ein Tipp daneben stünde sofort öffentlich da.
  if (String(formData.get('grund') ?? '').trim()) {
    redirect(`/mit-glied/admin/inbox/${storyId}?fehler=beides`);
  }
  const service = createSupabaseServiceClient();
  await verlangeZustimmung(service, 'bericht', storyId, `/mit-glied/admin/inbox/${storyId}`);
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
    console.error('[admin-approve]', fehlerKurz(error));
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

/**
 * Bricht ab, wenn am Text keine gültige Zustimmung steht. Der Vermerk kann danach nicht mehr
 * verschwinden, ohne dass der Text selbst gelöscht wird, und dann trifft das Freigeben nichts.
 */
async function verlangeZustimmung(
  service: ReturnType<typeof createSupabaseServiceClient>,
  art: ZustimmungsArt,
  id: string,
  seite: string,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const texte = service.from(art === 'bericht' ? 'stories' : 'story_comments') as any;
  const { data, error } = await texte.select('flags').eq('id', id).maybeSingle();
  if (error) {
    console.error('[admin-zustimmung]', fehlerKurz(error));
    redirect(`${seite}?fehler=datenbank`);
  }
  // Zurückgezogen, während die Seite noch offen war.
  if (!data) redirect('/mit-glied/admin/inbox?fehler=weg');
  if (!zustimmungAn(art, data.flags)) redirect(`${seite}?fehler=zustimmung`);
}

/**
 * Kommentar-Freigabe (vormoderiert, Entscheidung Kethe 2026-11-14).
 * Freigegebene Kommentare erscheinen auf /stimmen, aber nur für Mitglieder.
 */
export async function approveCommentAction(formData: FormData): Promise<void> {
  const commentId = String(formData.get('comment_id') ?? '');
  if (!UUID_RE.test(commentId) || !SCHREIBEN_OFFEN) return;

  const session = await requireAdminWithMfa();
  const service = createSupabaseServiceClient();
  await verlangeZustimmung(service, 'resonanz', commentId, '/mit-glied/admin/inbox');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commentsTable = service.from('story_comments') as any;
  const { data: updated, error } = await commentsTable
    .update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: session.user.id,
    })
    .eq('id', commentId)
    .eq('status', 'pending')
    .select('id');

  if (error) {
    console.error('[admin-comment-approve]', fehlerKurz(error));
    return;
  }
  // Schon entschieden oder unbekannt: kein Audit-Eintrag für etwas, das nicht passiert ist.
  if (!Array.isArray(updated) || updated.length === 0) return;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  await auditTable.insert({
    admin_id: session.user.id,
    action: 'approve',
    target_type: 'comment',
    target_id: commentId,
  });

  revalidatePath('/mit-glied/admin/inbox');
  revalidatePath('/stimmen');
}

/** Bei welchem Stand ein Schritt gilt, und welcher danach gilt. Ohne `nach` ändert sich keiner. */
const WECHSEL: Record<Schritt, { von: string; nach?: 'approved' | 'rejected' }> = {
  abgelehnt: { von: 'pending', nach: 'rejected' },
  herunter: { von: 'approved', nach: 'rejected' },
  wieder: { von: 'rejected', nach: 'approved' },
  bleibt: { von: 'approved' },
  gelesen: { von: 'pending' },
};

/**
 * Alles außer durchlassen: Wartendes ablehnen, Erschienenes herunternehmen oder wieder zeigen,
 * Gemeldetes stehen lassen, wartende Texte mit Krisenwort als gelesen abhaken. Nichts davon löscht.
 *
 * Ablehnen und Herunternehmen gehen nur mit Grund. Wer den Text geschrieben hat, liest ihn.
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

  // Wartende Kommentare stehen nur in der Inbox, alles andere auf der Seite des Berichts.
  const inbox = '/mit-glied/admin/inbox';
  const wartet = WECHSEL[schritt].von === 'pending';
  const seite = wartet && art === 'comment' ? inbox : `${inbox}/${storyId}`;
  const grund = String(formData.get('grund') ?? '').trim().slice(0, 500);
  const { von, nach } = WECHSEL[schritt];
  if (nach === 'rejected' && !grund) redirect(`${seite}?fehler=grund`);
  if (schritt === 'bleibt' && grund) redirect(`${seite}?fehler=beides`);

  const service = createSupabaseServiceClient();
  // Was wieder erscheint, braucht dieselbe Zustimmung wie beim Durchlassen. Eigene Berichte des
  // Clubs haben keinen Vermerk.
  if (schritt === 'wieder' && !VOM_CLUB.includes(id)) {
    await verlangeZustimmung(service, art === 'story' ? 'bericht' : 'resonanz', id, seite);
  }
  const meldungen = await eigeneMeldungen(formData, id, storyId);
  if (!meldungen) redirect(`${seite}?fehler=datenbank`);
  if (schritt === 'bleibt' && meldungen.length === 0) redirect(seite);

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
    console.error(`[admin-${schritt}]`, fehlerKurz(error));
    redirect(`${seite}?fehler=datenbank`);
  }
  // Inzwischen anders entschieden, zum Beispiel in einem zweiten Tab: Die Seite zeigt den neuen Stand.
  if (!data?.length) redirect(seite);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: protokollError } = await (service.from('admin_audit_log') as any).insert({
    admin_id: session.user.id,
    action: nach === 'rejected' ? 'reject' : 'approve',
    target_type: art,
    target_id: id,
    metadata: {
      schritt,
      ...(nach === 'rejected' && { grund }),
      ...(meldungen.length > 0 && { meldungen }),
    },
  });
  if (protokollError) {
    console.error(`[admin-${schritt}-protokoll]`, fehlerKurz(protokollError));
    redirect(`${seite}?fehler=${nach ? 'protokoll' : 'datenbank'}`);
  }

  revalidatePath('/', 'layout');
  // Zurück an die Stelle, an der entschieden wurde. Dort steht jetzt, was gilt.
  redirect(art === 'comment' && !wartet ? `${seite}#kommentar-${id}` : seite);
}

/** Nur Meldungen, die es gibt und die zu genau diesem Text gehören. `null`: Datenbank antwortet nicht. */
async function eigeneMeldungen(
  formData: FormData,
  id: string,
  storyId: string,
): Promise<string[] | null> {
  const gesehen = new Set(formData.getAll('meldung').map(String));
  if (gesehen.size === 0) return [];
  // Alle Kennungen in der Anfrage würden bei einer Meldewelle zu lang. Also hier vergleichen.
  const gemeldet = await loadGemeldet(storyId);
  const meldungen = gemeldet?.find((g) => g.id === id)?.meldungen ?? [];
  return gemeldet && meldungen.map((m) => m.id).filter((m) => gesehen.has(m));
}

export async function rejectAction(formData: FormData): Promise<void> {
  await moderiere(formData, 'abgelehnt');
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

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { getCurrentMember } from '@/lib/members/auth';
import { clearAdminAal2Expiry } from '@/lib/members/admin-session';
import { makeExPseudonym } from '@/lib/members/pseudonym';
import { deleteContact, requestNewsletterDoubleOptIn } from '@/lib/brevo';

/**
 * Logout — beendet die aktuelle Session.
 *
 * `scope: 'global'` revokiert alle aktiven Sessions des Users (alle Geräte),
 * was Doktrin MEMBER_CONCEPT.md §6 als first-class Feature verlangt.
 * `scope: 'local'` beendet nur das aktuelle Gerät.
 */

export async function logoutAction(formData: FormData) {
  const allDevices = formData.get('scope') === 'global';
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: allDevices ? 'global' : 'local' });
  // Admin-Idle-Cookie immer mitlöschen, damit nach Re-Login der nächste
  // Admin-Zugriff einen frischen TOTP-Challenge erzwingt.
  await clearAdminAal2Expiry();
  redirect('/');
}

/**
 * Account-Löschung — Soft-Delete-Doktrin.
 *
 * DSGVO-Pflicht. Brand-Voice (MEMBER_CONCEPT.md §6, Update 2026-06-24):
 * „dein bekenntnis bleibt, du gehst." Die Klick-Bestätigung passiert auf
 * /mit-glied/loeschen, diese Action führt aus.
 *
 * Mechanik:
 *  1. Pending + Rejected Stories werden hard-deleted (kein Brand-Wert,
 *     waren nie public)
 *  2. Approved Stories werden anonymisiert: pseudonym = `alter-X` /
 *     `alte-X` / `altes-X` (Genus aus dem führenden Synonym). FK
 *     `stories.user_id` wird via Migration 0004 (ON DELETE SET NULL)
 *     automatisch auf NULL gesetzt sobald auth.users gelöscht ist.
 *  3. `auth.admin.deleteUser` löscht den auth.users-Eintrag — Mail, IPs,
 *     Sessions, profile (CASCADE), pending/rejected reports (CASCADE)
 *  4. Sign-out + Redirect zur Pre-Login-Page mit Brand-Bestätigung
 *
 * blocklist + admin_audit_log haben ON DELETE SET NULL auf banned_by/admin_id,
 * bleiben erhalten (gewollt: gebannte User-Spur bleibt).
 */
export async function deleteAccountAction() {
  const session = await getCurrentMember();
  if (!session) redirect('/mit-glied?error=not_signed_in');

  const service = createSupabaseServiceClient();
  const exPseudonym = makeExPseudonym(session.profile.pseudonym);

  // Schritt 1: pending + rejected hart löschen — waren nie public
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const { error: removeError } = await storiesTable
    .delete()
    .eq('user_id', session.user.id)
    .neq('status', 'approved');

  // Schritt 2: approved Stories anonymisieren (pseudonym → ex-marker)
  // Ohne Statusfilter: Wird ein Bericht genau jetzt heruntergenommen, bliebe sonst der alte Name.
  // Der user_id-NULL-Setter passiert automatisch durch FK SET NULL bei
  // Schritt 3 — wir machen ihn hier nicht selbst, damit das Update als
  // einzelne atomare Operation läuft.
  const { error: renameError } = await storiesTable
    .update({ pseudonym: exPseudonym })
    .eq('user_id', session.user.id);

  // Danach lässt sich ein Bericht keinem Konto mehr zuordnen. Scheitert das
  // Umbenennen, bliebe der alte Name für immer stehen: also vorher abbrechen.
  if (removeError || renameError) {
    console.error('[delete-account] stories', removeError ?? renameError);
    redirect('/mit-glied/loeschen?error=delete_failed');
  }

  // Schritt 3: auth.users hart löschen — CASCADE löscht profile,
  // SET NULL setzt stories.user_id auf NULL
  const { error } = await service.auth.admin.deleteUser(session.user.id);
  if (error) {
    console.error('[delete-account]', error);
    redirect('/mit-glied/loeschen?error=delete_failed');
  }

  // Schritt 3b: Mail-Adresse auch aus Brevo entfernen (DSGVO, Audit M5).
  // Fehler blockieren die Löschung nicht, werden aber geloggt.
  if (session.user.email) {
    const brevo = await deleteContact(session.user.email);
    if (!brevo.ok) console.error('[delete-account] brevo delete failed:', brevo.reason);
  }

  // Schritt 4: Session lokal beenden und zur Pre-Login-Page mit Bestätigung
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: 'global' });

  redirect('/mit-glied?deleted=1');
}

/**
 * Newsletter-Toggle — abonnieren oder abbestellen aus dem Member-Slot.
 *
 * Wenn `enable === true`: Email wird zur Brevo-Liste hinzugefügt + profile.newsletter_opt_in
 * auf true gesetzt. Wenn `enable === false`: aus der Liste entfernt + Flag auf false.
 *
 * Brevo-Fehler werden NICHT geblockt — wir setzen das DB-Flag trotzdem, damit
 * der UI-State konsistent bleibt. Bei Fehler wird geloggt und in den nächsten
 * Login/Sync versucht. User soll nicht in einem Inkonsistenz-Zustand hängen.
 *
 * Anmelden schickt eine Brevo-Bestätigungsmail (echtes Double-Opt-In),
 * abbestellen löscht den Kontakt komplett aus Brevo.
 */
export async function toggleNewsletterAction(formData: FormData) {
  const session = await getCurrentMember();
  if (!session) redirect('/mit-glied?error=not_signed_in');

  const enable = formData.get('enable') === 'on';
  const email = session.user.email;
  if (!email) {
    console.error('[toggleNewsletter] no email on user');
    return;
  }

  const brevoResult = enable
    ? await requestNewsletterDoubleOptIn(email)
    : await deleteContact(email);

  if (!brevoResult.ok) {
    console.error('[toggleNewsletter] brevo call failed:', brevoResult.reason);
  }

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (service.from('profiles') as any)
    .update({ newsletter_opt_in: enable })
    .eq('user_id', session.user.id);

  if (error) {
    console.error('[toggleNewsletter] profile update failed:', error);
  }

  revalidatePath('/mit-glied/eingang');
}

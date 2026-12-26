'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { getCurrentMember } from '@/lib/members/auth';
import { clearAdminAal2Expiry } from '@/lib/members/admin-session';
import { makeExPseudonym } from '@/lib/members/pseudonym';
import { nurVermerk } from '@/lib/members/zustimmung';
import { schreibeAnsKonto } from '@/lib/members/zustimmung-konto';
import { deleteContact, requestNewsletterDoubleOptIn } from '@/lib/brevo';
import type { RuecknahmeState } from './konto-types';
import { fehlerKurz } from '@/lib/fehler';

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
 * DSGVO-Pflicht. Die Frage nach den erschienenen Berichten und die Klick-Bestätigung
 * passieren auf /mit-glied/loeschen, diese Action führt aus.
 *
 * Mechanik:
 *  1. Berichte werden gelöscht. Nur mit `berichte=bleiben` bleiben die erschienenen.
 *     Fehlt die Angabe oder ist sie falsch, gehen alle: Stehen bleibt nur, was
 *     jemand ausdrücklich stehen lassen will.
 *  2. Was bleibt, wird anonymisiert: pseudonym = `alter-X` /
 *     `alte-X` / `altes-X` (Genus aus dem führenden Synonym). FK
 *     `stories.user_id` wird via Migration 0004 (ON DELETE SET NULL)
 *     automatisch auf NULL gesetzt sobald auth.users gelöscht ist.
 *  3. `auth.admin.deleteUser` löscht den auth.users-Eintrag — Mail, IPs,
 *     Sessions, profile, Kommentare und Reaktionen (CASCADE)
 *  4. Sign-out + Redirect zur Pre-Login-Page mit Brand-Bestätigung
 *
 * blocklist + admin_audit_log haben ON DELETE SET NULL auf banned_by/admin_id,
 * bleiben erhalten (gewollt: gebannte User-Spur bleibt).
 */
export async function deleteAccountAction(formData: FormData) {
  const session = await getCurrentMember();
  if (!session) redirect('/mit-glied?error=not_signed_in');

  const service = createSupabaseServiceClient();
  const exPseudonym = makeExPseudonym(session.profile.pseudonym);
  const bleiben = formData.get('berichte') === 'bleiben';

  // Schritt 1: Berichte löschen, auf Wunsch ohne die erschienenen
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const weg = storiesTable.delete().eq('user_id', session.user.id);
  const { error: removeError } = await (bleiben ? weg.neq('status', 'approved') : weg);

  // Schritt 2: was noch da ist, anonymisieren (pseudonym → ex-marker)
  // Ohne Statusfilter: Wird ein Bericht genau jetzt heruntergenommen, bliebe sonst der alte Name.
  // Der user_id-NULL-Setter passiert automatisch durch FK SET NULL bei
  // Schritt 3 — wir machen ihn hier nicht selbst, damit das Update als
  // einzelne atomare Operation läuft.
    const { error: renameError } = await storiesTable
    .update({ pseudonym: exPseudonym })
    .eq('user_id', session.user.id);
  const { data: rest, error: restError } = await storiesTable
    .select('id, flags')
    .eq('user_id', session.user.id);
  // Was das Programm im Text gefunden hat, etwa zu Suizid, bleibt nicht an einem Bericht hängen, den
  // die Person danach nicht mehr löschen kann. Nur der Nachweis der Zustimmung bleibt.
  const geputzt = await Promise.all(
    ((rest ?? []) as { id: string; flags: string[] | null }[]).map(({ id, flags }) =>
      storiesTable.update({ flags: nurVermerk(flags) }).eq('id', id),
    ),
  );

  // Danach lässt sich ein Bericht keinem Konto mehr zuordnen. Scheitert das
  // Umbenennen, bliebe der alte Name für immer stehen: also vorher abbrechen.
    const storiesError =
    removeError ?? renameError ?? restError ?? geputzt.find((g) => g.error)?.error;
  if (storiesError) {
    console.error('[delete-account] stories', fehlerKurz(storiesError));
    redirect('/mit-glied/loeschen?error=delete_failed');
  }

  // Schritt 3: auth.users hart löschen — CASCADE löscht profile,
  // SET NULL setzt stories.user_id auf NULL
  const { error } = await service.auth.admin.deleteUser(session.user.id);
  if (error) {
    console.error('[delete-account]', fehlerKurz(error));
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

  // Gelöschte Berichte sollen auch auf der Startseite sofort weg sein, umbenannte neu heißen.
  revalidatePath('/', 'layout');
  redirect(`/mit-glied?deleted=1${bleiben ? '&berichte=bleiben' : ''}`);
}

/**
 * Nimmt die Zustimmung zu Kommentaren und Reaktionen zurück (Art. 7 Abs. 3): Vermerk am Konto weg,
 * dann alle eigenen Kommentare und Reaktionen löschen, in jedem Stand. In dieser Reihenfolge, damit
 * aus einem zweiten Tab nichts mehr nachkommt, siehe `stimmtNochZu`. Lässt sich wiederholen.
 */
export async function zustimmungZuruecknehmenAction(
  _prev: RuecknahmeState,
  _formData: FormData,
): Promise<RuecknahmeState> {
  const session = await getCurrentMember();
  if (!session) {
    return {
      status: 'error',
      message: 'du bist nicht mehr eingeloggt. hol dir unter mit-glied einen neuen link.',
    };
  }

  if (!(await schreibeAnsKonto(session.user.id, null))) {
    return {
      status: 'error',
      message:
        'das hat nicht geklappt, es ist noch alles da. probier es nochmal oder schreib uns an hello@smallp.club.',
    };
  }

  const service = createSupabaseServiceClient();
  const loesche = (tabelle: 'story_comments' | 'story_reactions') =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (service.from(tabelle) as any).delete().eq('user_id', session.user.id);
  const [kommentare, reaktionen] = await Promise.all([
    loesche('story_comments'),
    loesche('story_reactions'),
  ]);
  revalidatePath('/', 'layout');
  const error = kommentare.error ?? reaktionen.error;
  if (error) {
    console.error('[zustimmung-zurueck]', error.code, error.message);
    return {
      status: 'error',
      message:
        'deine zustimmung ist zurückgenommen, aber wir konnten noch nicht alles löschen. drück nochmal oder schreib uns an hello@smallp.club.',
    };
  }
  return { status: 'success' };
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
    console.error('[toggleNewsletter] profile update failed:', fehlerKurz(error));
  }

  revalidatePath('/mit-glied/eingang');
}

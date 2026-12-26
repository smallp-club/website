'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdminWithMfa } from '@/lib/members/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { verifyTotpForReauth } from '@/lib/members/mfa';
import { hashEmail, hashIp } from '@/lib/hash';
import { deleteContact, sendeMail } from '@/lib/brevo';
import { fehlerKurz } from '@/lib/fehler';
import { sperrenZiel } from '../_components/protokoll';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Sperren über die Mail-Adresse, wahlweise mit IP. Mail und IP landen nur als Prüfwert auf der Liste.
 * Hat die Adresse ein Konto, endet es jetzt, nicht erst beim nächsten Login. Sonst bliebe eine
 * laufende Session aktiv (Security-Audit 2026-11).
 *
 * Re-Auth via TOTP: jeder Ban verlangt einen frischen 6-stelligen Code. Doktrin
 * MEMBER_SECURITY.md §7. Ohne Code oder bei Falsch-Code: redirect mit ?reauth=failed, kein DB-write.
 */
export async function banAction(formData: FormData): Promise<void> {
  const session = await requireAdminWithMfa();
  const seite = '/mit-glied/admin/blocklist';
  await verlangeCode(formData, seite);

  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const ip = String(formData.get('ip') ?? '').trim();
  if (!email && !ip) return;
  const reason = verlangeGrund(formData, seite);

  const service = createSupabaseServiceClient();
  const userId = email ? await findUserIdByEmail(service, email) : null;
  if (userId === undefined) redirect(`${seite}?fehler=datenbank`);
  if (userId) {
    await sperreKonto({ service, adminId: session.user.id, seite, userId, email, ip, reason });
  }

  const eintrag = await setzeAufListe(service, session.user.id, email, ip, reason);
  if (!eintrag) redirect(`${seite}?fehler=datenbank`);
  await protokolliere(service, {
    admin_id: session.user.id,
    action: 'ban',
    target_type: 'blocklist',
    target_id: eintrag,
    metadata: { reason, removed_user_id: null },
  });
  revalidatePath('/mit-glied/admin', 'layout');
  redirect(`${seite}?gesperrt=liste`);
}

/**
 * Unban: Blocklist-Eintrag entfernen + Audit-Log.
 * Auch hier Re-Auth via TOTP — Unban ist sensitiv (re-enables Account).
 */
export async function unbanAction(formData: FormData): Promise<void> {
  const session = await requireAdminWithMfa();

  const totpCode = String(formData.get('totp_code') ?? '').trim();
  if (!(await verifyTotpForReauth(totpCode))) {
    redirect('/mit-glied/admin/blocklist?reauth=failed');
  }

  const blocklistId = String(formData.get('blocklist_id') ?? '');
  if (!blocklistId) return;

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const blocklistTable = service.from('blocklist') as any;
  const { error } = await blocklistTable.delete().eq('id', blocklistId);
  if (error) {
    console.error('[admin-unban]', fehlerKurz(error));
    redirect('/mit-glied/admin/blocklist?fehler=datenbank');
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  await auditTable.insert({
    admin_id: session.user.id,
    action: 'unban',
    target_type: 'blocklist',
    target_id: blocklistId,
  });

  revalidatePath('/mit-glied/admin/blocklist');
  revalidatePath('/mit-glied/admin/audit');
  redirect('/mit-glied/admin/blocklist?gesperrt=frei');
}

/**
 * Sperren von einem Text aus, egal wie über ihn entschieden ist. Ein Bericht bleibt dabei als
 * abgelehnt stehen, ein Kommentar geht mit dem Konto.
 */
export async function banUserFromTextAction(formData: FormData): Promise<void> {
  const session = await requireAdminWithMfa();
  const storyId = String(formData.get('story_id') ?? '');
  const commentId = String(formData.get('comment_id') ?? '');
  if (!UUID_RE.test(storyId) || (commentId && !UUID_RE.test(commentId))) return;
  const bericht = `/mit-glied/admin/inbox/${storyId}`;
  const seite = sperrenZiel(storyId, commentId);
  await verlangeCode(formData, seite);
  const reason = verlangeGrund(formData, seite);

  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const texte = service.from(commentId ? 'story_comments' : 'stories') as any;
  let anfrage = texte.select('user_id, pseudonym').eq('id', commentId || storyId);
  if (commentId) anfrage = anfrage.eq('story_id', storyId);
  const { data: text, error } = await anfrage.maybeSingle();
  if (error) {
    console.error('[admin-ban] text', fehlerKurz(error));
    redirect(mit(seite, 'fehler', 'datenbank'));
  }
  if (!text) redirect('/mit-glied/admin/inbox?fehler=weg');
  const { user_id: userId, pseudonym } = text as { user_id: string | null; pseudonym: string };
  if (!userId) redirect(mit(bericht, 'fehler', 'ohnekonto'));

  const { data, error: userError } = await service.auth.admin.getUserById(userId);
  if (userError || !data.user?.email) {
    console.error('[admin-ban] user', fehlerKurz(userError));
    redirect(mit(seite, 'fehler', 'datenbank'));
  }
  await sperreKonto({
    service,
    adminId: session.user.id,
    seite,
    // Der Bericht über dem Kommentar kann von derselben Person sein. Dann gibt es ihn nicht mehr.
    danach: commentId ? '/mit-glied/admin/blocklist' : bericht,
    userId,
    email: data.user.email.toLowerCase(),
    reason,
    text: { art: commentId ? 'comment' : 'story', id: commentId || storyId, pseudonym },
  });
}

/** Hängt an, was passiert ist. Die Seite zum Sperren hat bei Kommentaren schon einen Zusatz. */
function mit(seite: string, name: 'fehler' | 'reauth' | 'gesperrt', wert: string): string {
  return `${seite}${seite.includes('?') ? '&' : '?'}${name}=${wert}`;
}

async function verlangeCode(formData: FormData, seite: string): Promise<void> {
  const totpCode = String(formData.get('totp_code') ?? '').trim();
  if (!(await verifyTotpForReauth(totpCode))) redirect(mit(seite, 'reauth', 'failed'));
}

/** Ohne Grund keine Sperre: Er geht wörtlich an die Person (Art. 17 der Verordnung (EU) 2022/2065). */
function verlangeGrund(formData: FormData, seite: string): string {
  const grund = String(formData.get('grund') ?? '').trim().slice(0, 500);
  if (!grund) redirect(mit(seite, 'fehler', 'grund'));
  return grund;
}

type ServiceClient = ReturnType<typeof createSupabaseServiceClient>;

interface Sperre {
  service: ServiceClient;
  adminId: string;
  /** Hier landet der Admin, wenn etwas hakt, mit `fehler`. */
  seite: string;
  /** Und hier, wenn die Sperre steht, mit `gesperrt`. Ohne Angabe dieselbe Seite. */
  danach?: string;
  userId: string;
  email: string;
  ip?: string;
  reason: string;
  /** Der Text, um den es ging. Ein Bericht bleibt, als abgelehnt. */
  text?: { art: 'story' | 'comment'; id: string; pseudonym: string };
}

/**
 * Beendet ein Konto: Berichte löschen, auch erschienene, Adresse sperren, Konto löschen, Mail mit dem
 * Grund. In dieser Reihenfolge, weil sich ein Bericht ohne Konto keinem mehr zuordnen lässt. Hakt ein
 * Schritt, bleibt das Konto stehen und der Admin kann es nochmal auslösen.
 *
 * Mit dem Konto gehen Profil, Kommentare und Reaktionen (Kaskade), und `getUser()` schlägt für jede
 * offene Session fehl.
 */
async function sperreKonto(sperre: Sperre): Promise<never> {
  const { service, adminId, seite, danach = seite, userId, email, ip = '', reason, text } = sperre;
  const bericht = text?.art === 'story' ? text.id : null;
  if (userId === adminId) redirect(mit(seite, 'fehler', 'selbst'));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const storiesTable = service.from('stories') as any;
  const weg = storiesTable.delete().eq('user_id', userId);
  const { error: berichteError } = await (bericht ? weg.neq('id', bericht) : weg);
  if (berichteError) {
    console.error('[admin-ban] stories', fehlerKurz(berichteError));
    redirect(mit(seite, 'fehler', 'berichte'));
  }
  // Ab hier fehlt vielleicht schon etwas unter „stimmen“, auch wenn ein späterer Schritt hakt.
  revalidatePath('/', 'layout');

  const eintrag = await setzeAufListe(service, adminId, email, ip, reason);
  if (!eintrag) redirect(mit(seite, 'fehler', 'halb'));

  const { error: kontoError } = await service.auth.admin.deleteUser(userId);
  if (kontoError) {
    console.error('[admin-ban] deleteUser', fehlerKurz(kontoError));
    redirect(mit(seite, 'fehler', 'halb'));
  }

  if (bericht) {
    // Ohne `approved_at` gilt er als nie erschienen. Sonst ließe er sich „wieder zeigen“.
    const { error } = await storiesTable
      .update({ status: 'rejected', approved_at: null, approved_by: null })
      .eq('id', bericht);
    if (error) console.error('[admin-ban] story', fehlerKurz(error));
  }
  await protokolliere(service, {
    admin_id: adminId,
    action: 'ban',
    target_type: text ? 'user' : 'blocklist',
    target_id: text ? userId : eintrag,
    metadata: text
      ? {
          reason,
          [`${text.art}_id`]: text.id,
          pseudonym: text.pseudonym,
          blocklist_id: eintrag,
        }
      : { reason, removed_user_id: userId },
  });

  const brevo = await deleteContact(email);
  if (!brevo.ok) console.error('[admin-ban] brevo delete failed:', brevo.reason);
  const verschickt = await sendeMail({
    an: email,
    betreff: 'dein konto bei uns',
    text: `wir haben dein konto gesperrt und gelöscht. der grund: ${reason}\n\nsiehst du das anders, schreib an hello@smallp.club. du kannst auch vor gericht gehen.`,
  });
  redirect(mit(danach, 'gesperrt', verschickt ? 'mail' : 'ohnemail'));
}

/**
 * Prüfwerte auf die Liste, die Kennung des Eintrags zurück. Steht die Adresse schon da, etwa nach
 * einem Versuch, der auf halbem Weg hängen blieb, gilt der neue Grund.
 */
async function setzeAufListe(
  service: ServiceClient,
  adminId: string,
  email: string,
  ip: string,
  reason: string,
): Promise<string | null> {
  const ipHash = ip ? hashIp(ip) : null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (service.from('blocklist') as any)
    .upsert(
      {
        // email_hash ist NOT NULL + unique. Für reine IP-Banns ein eindeutiger Platzhalter, der nie
        // zu einer echten Mail passt (Audit L7).
        email_hash: email ? hashEmail(email) : `ip-only:${ipHash}`,
        // Fehlt die IP, bleibt eine stehen, die schon auf der Liste war.
        ...(ipHash && { ip_hash: ipHash }),
        reason,
        banned_by: adminId,
      },
      { onConflict: 'email_hash' },
    )
    .select('id')
    .single();
  if (error) {
    console.error('[admin-ban] blocklist', fehlerKurz(error));
    return null;
  }
  return (data as { id: string }).id;
}

async function protokolliere(
  service: ServiceClient,
  eintrag: Record<string, unknown>,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (service.from('admin_audit_log') as any).insert(eintrag);
  if (error) console.error('[admin-ban] protokoll', fehlerKurz(error));
}

/**
 * Supabase hat kein getUserByEmail; der Club ist klein, Blättern reicht. `null`: kein Konto.
 * `undefined`: keine Antwort. Dann nicht sperren, sonst bliebe ein Konto unbemerkt stehen.
 */
async function findUserIdByEmail(
  service: ServiceClient,
  email: string,
): Promise<string | null | undefined> {
  const perPage = 1000;
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage });
    if (error) {
      console.error('[admin-ban] listUsers failed:', fehlerKurz(error));
      return undefined;
    }
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < perPage) return null;
  }
  return null;
}

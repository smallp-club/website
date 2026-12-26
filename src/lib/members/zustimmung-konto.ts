/**
 * Zustimmung zu Kommentaren und Reaktionen am Konto schreiben, nachlesen und zurücknehmen.
 * Läuft über die Service-Role: `userId` kommt immer aus der Session.
 */

import 'server-only';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { KONTO_SCHLUESSEL, zustimmungAmKonto, type Zustimmung } from './zustimmung';
import { fehlerKurz } from '@/lib/fehler';

/** `false`: nicht gespeichert, dann darf auch der Text oder Tipp nicht gespeichert werden. */
export async function schreibeAnsKonto(
  userId: string,
  zustimmung: Zustimmung | null,
): Promise<boolean> {
  // Supabase führt `app_metadata` zusammen, `null` nimmt nur diesen Schlüssel weg.
  const { error } = await createSupabaseServiceClient().auth.admin.updateUserById(userId, {
    app_metadata: { [KONTO_SCHLUESSEL]: zustimmung },
  });
  if (error) console.error('[zustimmung-konto]', error.message);
  return !error;
}

/**
 * Frisch aus der Datenbank. Nach dem Speichern eines Kommentars oder einer Reaktion gefragt, damit
 * nichts stehen bleibt, wenn die Zustimmung im selben Moment in einem zweiten Tab zurückgeht.
 * `null` heißt: Die Datenbank antwortet nicht.
 */
export async function stimmtNochZu(userId: string): Promise<boolean | null> {
  const { data, error } = await createSupabaseServiceClient().auth.admin.getUserById(userId);
  if (error) {
    console.error('[zustimmung-konto-lesen]', error.message);
    return null;
  }
  return zustimmungAmKonto(data.user.app_metadata) !== null;
}

/**
 * Wie viele eigene Kommentare und Reaktionen es gibt, auch wartende und abgelehnte.
 * `null` heißt: Die Datenbank antwortet nicht.
 */
export async function zaehleResonanz(userId: string): Promise<number | null> {
  const service = createSupabaseServiceClient();
  const zaehle = (tabelle: 'story_comments' | 'story_reactions') =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (service.from(tabelle) as any)
      .select('story_id', { count: 'exact', head: true })
      .eq('user_id', userId);
  const [kommentare, reaktionen] = await Promise.all([
    zaehle('story_comments'),
    zaehle('story_reactions'),
  ]);
  if (kommentare.error || reaktionen.error) {
    console.error('[resonanz-zaehlen]', fehlerKurz(kommentare.error ?? reaktionen.error));
    return null;
  }
  return (kommentare.count ?? 0) + (reaktionen.count ?? 0);
}

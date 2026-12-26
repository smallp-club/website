import 'server-only';

import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { fehlerKurz } from '@/lib/fehler';

/** Steht diese Mail (oder IP) auf der Sperrliste? Wirft, wenn die Datenbank nicht antwortet. */
export async function stehtAufSperrliste(
  emailHash: string,
  ipHash: string | null,
): Promise<boolean> {
  const service = createSupabaseServiceClient();
  const steht = async (spalte: 'email_hash' | 'ip_hash', wert: string) => {
    // supabase-js wirft bei DB-Fehlern nicht, sondern liefert `error` zurück.
    // Ohne diesen Check wäre ein Fehler „nicht gebannt" (Security-Audit 2026-11).
    const { data, error } = await service
      .from('blocklist')
      .select(spalte)
      .eq(spalte, wert)
      .limit(1);
    if (error) throw error;
    return (data ?? []).length > 0;
  };
  return (
    (await steht('email_hash', emailHash)) || (ipHash !== null && (await steht('ip_hash', ipHash)))
  );
}

/**
 * Für das Login-Formular. Wer auf ein Ja hin etwas löscht, nimmt `stehtAufSperrliste`, denn hier
 * gilt eine Adresse auch bei einem Ausfall als gesperrt.
 */
export async function isBanned(emailHash: string, ipHash: string | null): Promise<boolean> {
  try {
    return await stehtAufSperrliste(emailHash, ipHash);
  } catch (err) {
    // Blocklist-Check ist ein Sicherheits-Gate — bei Fehler nicht blind
    // durchlassen. Production: fail-closed (als gebannt behandeln), sonst
    // könnte ein gebannter User einen DB-Aussetzer als Wiedereintritt nutzen.
    // Der Magic-Link-Flow hängt ohnehin an derselben Supabase-Instanz, ein
    // echter Ausfall blockiert den Login also sowieso.
    console.error('[isBanned] lookup failed:', fehlerKurz(err));
    return process.env.NODE_ENV === 'production';
  }
}

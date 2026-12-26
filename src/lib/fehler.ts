/**
 * Was von einem Fehler ins Serverprotokoll darf: Kennung und Meldung der Datenbank, sonst nur der
 * Name. Nie das ganze Objekt. In `details` steht bei Supabase die Zeile, die nicht ging, also auch
 * der Text eines Mit-glieds, und Upstash schreibt den Schlüssel samt Kontonummer in die Meldung.
 */
export function fehlerKurz(fehler: unknown): string {
  if (typeof fehler !== 'object' || fehler === null) return typeof fehler;
  const { code, message, name } = fehler as { code?: unknown; message?: unknown; name?: unknown };
  if (typeof code === 'string' && code) return `${code} ${String(message ?? '')}`.trim();
  return typeof name === 'string' ? name : 'fehler';
}

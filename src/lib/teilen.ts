export type TeilenStand = '' | 'kopiert' | 'geteilt' | 'ging-nicht';

export async function linkKopieren(url: string): Promise<TeilenStand> {
  try {
    await navigator.clipboard.writeText(url);
    return 'kopiert';
  } catch {
    return 'ging-nicht';
  }
}

/** Öffnet das Teilen-Menü vom Handy. Gibt es keins, landet der Link in der Zwischenablage. */
export async function linkTeilen(data: { url: string; text?: string }): Promise<TeilenStand> {
  if (!navigator.share) return linkKopieren(data.url);
  try {
    await navigator.share(data);
    return 'geteilt';
  } catch (err) {
    // Wer das Menü wieder zumacht, hat nichts falsch gemacht.
    return err instanceof DOMException && err.name === 'AbortError' ? '' : 'ging-nicht';
  }
}

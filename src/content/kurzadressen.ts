/**
 * Kurze Adressen für Flyer und Sticker: smallp.club/<wort> führt auf eine Seite.
 * Das Wort steht auf dem Papier und bleibt für immer. Das Ziel lässt sich hier ändern,
 * ohne neu zu drucken. Je Werbetext ein Wort, nie je Ort oder Stapel: Wir zählen nicht mit.
 * Das Wort verrät das Thema nicht, es steht vielleicht im Verlauf.
 */
const KURZADRESSEN: Record<string, string> = {
  hi: '/normal', // Flyer „bin ich normal?“ fürs Wartezimmer
};

export function kurzadresse(pfad: string): string | undefined {
  const wort = pfad.replace(/^\/|\/$/g, '').toLowerCase();
  return Object.hasOwn(KURZADRESSEN, wort) ? KURZADRESSEN[wort] : undefined;
}

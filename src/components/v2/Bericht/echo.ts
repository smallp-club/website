import type { Echo } from '@/lib/members/resonance-shared';
import { zahlwort } from '@/lib/zahlwort';

const SATZ: Array<[keyof Echo, string, string]> = [
  ['kenn_ich', 'jemand kennt das.', 'kennen das.'],
  ['danke', 'jemand sagt danke.', 'sagen danke.'],
  ['regt_an', 'jemand denkt drüber nach.', 'denken drüber nach.'],
  ['comments', 'ein kommentar steht drunter.', 'kommentare stehen drunter.'],
];

/** Ein Satz je Art, „drei kennen das.“ zuerst. Was null ist, kommt nicht vor. */
export function echoSaetze(echo: Echo): string[] {
  return SATZ.filter(([art]) => echo[art] > 0).map(([art, einer, mehrere]) =>
    echo[art] === 1 ? einer : `${zahlwort(echo[art])} ${mehrere}`,
  );
}

/** So viele Zettel kleben dran. Kommentare zählen nicht mit, die tragen einen Clubnamen. */
export function zettelZahl(echo: Echo): number {
  return echo.kenn_ich + echo.danke + echo.regt_an;
}

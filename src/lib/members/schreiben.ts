/**
 * Der Schalter für Berichte, Kommentare und Reaktionen. Jeder Text und jeder Tipp braucht dazu die
 * ausdrückliche Zustimmung, siehe `zustimmung.ts`.
 * Steht hier false, gehen Formulare, Wege und Texte überall zusammen zu. Zurückziehen, löschen und
 * eine Zustimmung zurücknehmen geht trotzdem immer.
 */
export const SCHREIBEN_OFFEN: boolean = true;

export const SCHREIBEN_ZU =
  'neue berichte und kommentare nehmen wir gerade nicht an. was schon da ist, kannst du weiter zurückziehen oder löschen.';

export const REAGIEREN_ZU = 'reagieren geht gerade nicht.';

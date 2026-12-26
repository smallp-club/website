/**
 * Wer den Club macht, steht überall unter seinem Clubnamen, wie jedes andere mit-glied auch.
 * Der bürgerliche Name steht nur dort, wo das Gesetz ihn verlangt: Impressum und Datenschutz.
 */
export const MACHER = 'gründungsglied';

/** Die anderen beiden vom Club. Berichte liest nur MACHER. */
export const BINDEGLIED = 'bindeglied';
export const STAMMGLIED = 'stammglied';

/**
 * Unser Versprechen: Wer per Mail meldet, bekommt eine Bestätigung und erfährt, was entschieden
 * ist. MACHER muss das halten. `false` nimmt es überall heraus (Impressum, Hausregeln, Meldeformular).
 */
export const MELDUNG_PER_MAIL: boolean = true;

/** Berichte, die der Club selbst geschrieben hat. Darunter steht ein anderer Clubname, deshalb sagen wir es dazu. */
export const VOM_CLUB: ReadonlyArray<string> = ['7ebc8761-2710-4747-881c-3ed9e0dc089e'];
export const VOM_CLUB_TEXT = 'vom club selbst geschrieben';

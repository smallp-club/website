/**
 * Meldungen zu Kommentaren. Eine eigene Tabelle gibt es nur für Berichte (`story_reports`). Hier
 * steht jede Meldung als Vermerk in `flags` am Kommentar: Kennung, Zeit und Grund, nie wer. Wird
 * der Kommentar gelöscht, ist sie mit weg.
 *
 * `flags` geht nie an den Browser. Erledigt ist eine Meldung wie bei Berichten über ihre Kennung
 * im Protokoll, siehe `aufgaben.ts`.
 */

import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Meldung } from './aufgaben';
import { GEMELDET } from './zustimmung';

/** Steht neben den Meldungen, damit die Datenbank danach suchen kann. */
export const MARKE = GEMELDET;

const MUSTER = /^gemeldet:([0-9a-f-]{36}):(\d{4}-\d\d-\d\dT[\d:.]+Z):([\s\S]*)$/;

/** So viel passt in die Adresse einer Anfrage, siehe `alsListe`. */
const MAX_LAENGE = 6000;

/** Älteste zuerst. */
export function meldungenAn(flags: ReadonlyArray<string> | null | undefined): Meldung[] {
  return (flags ?? []).flatMap((flag) => {
    const [, id, reported_at, reason] = MUSTER.exec(flag) ?? [];
    return id && reported_at ? [{ id, reported_at, reason: reason || null }] : [];
  });
}

/** `flags` mit einer Meldung mehr. Wird es zu viel, fallen die ältesten Meldungen weg. */
export function mitMeldung(flags: ReadonlyArray<string>, grund: string): string[] {
  const rest = flags.filter((f) => !f.startsWith(GEMELDET));
  const meldungen = [
    ...flags.filter((f) => MUSTER.test(f)),
    `${GEMELDET}:${randomUUID()}:${new Date().toISOString()}:${grund}`,
  ];
  const alle = () => [...rest, MARKE, ...meldungen];
  while (meldungen.length > 1 && encodeURIComponent(alsListe(alle())).length > MAX_LAENGE) {
    meldungen.shift();
  }
  return alle();
}

/** Für `containedBy`: Supabase setzt keine Anführungszeichen, im Grund können Kommas stehen. */
export function alsListe(werte: ReadonlyArray<string>): string {
  return `{${werte.map((w) => `"${w.replace(/[\\"]/g, '\\$&')}"`).join(',')}}`;
}

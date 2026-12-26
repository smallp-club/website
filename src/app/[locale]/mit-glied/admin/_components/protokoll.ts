/** Wie Stand und Entscheidungen im Admin heißen, überall gleich. */

import type { AdminAuditLogRow, StoryRow } from '@/lib/supabase/types';
import { zustimmungAn, type ZustimmungsArt } from '@/lib/members/zustimmung';
import { VOM_CLUB, VOM_CLUB_TEXT } from '@/content/macher';
import { istHeruntergenommen } from '../../erfahrungen/neu/story-types';

/**
 * Was außer durchlassen passiert ist. Die Datenbank kennt nur `approve` und
 * `reject`, der genaue Schritt steht in `metadata.schritt`.
 */
export type Schritt = 'abgelehnt' | 'herunter' | 'wieder' | 'bleibt' | 'gelesen';

const SCHRITT: Record<Schritt, string> = {
  abgelehnt: 'abgelehnt',
  herunter: 'heruntergenommen',
  wieder: 'wieder gezeigt',
  bleibt: 'gemeldet, stehen gelassen',
  gelesen: 'gelesen',
};

const AKTION: Record<string, string> = {
  approve: 'durchgelassen',
  reject: 'abgelehnt',
  ban: 'gesperrt',
  unban: 'entsperrt',
  role_change: 'rolle geändert',
  mfa_enroll: '2fa eingerichtet',
  mfa_unenroll: '2fa entfernt',
  mfa_backup_regen: 'backup-codes neu',
  mfa_verify: '2fa bestätigt',
};

const ZIEL: Record<string, string> = {
  story: 'bericht',
  comment: 'kommentar',
  user: 'user',
  blocklist: 'blocklist-eintrag',
  mfa: '2fa',
};

const STAND: Record<string, string> = {
  pending: 'in prüfung',
  approved: 'veröffentlicht',
  rejected: 'nicht durch',
};

/** Warum „durchlassen“ gesperrt ist, solange `SCHREIBEN_OFFEN` nicht gilt. */
const GESPERRT = 'durchlassen ist gesperrt, weil schreiben gerade zu ist.';

export const FREIGEBEN_ZU = {
  bericht: `${GESPERRT} so lange wartet er hier, und andere sehen ihn nicht.`,
  kommentare: `${GESPERRT} so lange warten die kommentare hier, und andere sehen sie nicht.`,
};

/** Warum „durchlassen“ an einem einzelnen Text ohne Zustimmung gesperrt ist. */
export const OHNE_ZUSTIMMUNG = {
  bericht:
    'durchlassen ist gesperrt, weil die zustimmung fehlt. wer den text geschrieben hat, sieht bei sich die frage, ob er erscheinen darf, und kann ja sagen oder ihn zurückziehen. bis dahin wartet er hier.',
  kommentar:
    'durchlassen ist gesperrt, weil die zustimmung fehlt. sie lässt sich bei kommentaren nicht nachholen. wer ihn geschrieben hat, kann ihn löschen und neu schreiben.',
  wieder: 'wieder zeigen geht hier nicht, weil die zustimmung fehlt.',
};

const TAG = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

/** Statt des Vermerks in `flags`: wann zugestimmt wurde, oder warum das fehlt. */
export function zustimmungLabel(
  art: ZustimmungsArt,
  text: Pick<StoryRow, 'id' | 'flags' | 'approved_at'>,
): string {
  const zustimmung = zustimmungAn(art, text.flags);
  if (zustimmung) return `zugestimmt am ${TAG.format(new Date(zustimmung.am)).toLowerCase()}`;
  if (VOM_CLUB.includes(text.id)) return VOM_CLUB_TEXT;
  return text.approved_at ? 'von früher, ohne zustimmung' : 'keine zustimmung';
}

/** Ob ein heruntergenommener Text wieder erscheinen darf. Der Server prüft dasselbe. */
export function darfWieder(art: ZustimmungsArt, text: Pick<StoryRow, 'id' | 'flags'>): boolean {
  return zustimmungAn(art, text.flags) !== null || VOM_CLUB.includes(text.id);
}

/** Steht vor dem Herunternehmen, damit niemand auf einen Rückweg baut, den es nicht gibt. */
export const RUECKWEG = {
  offen: 'du kannst ihn später wieder zeigen.',
  zu: 'wieder zeigen geht danach nicht, weil die zustimmung fehlt.',
};

/** Die Seite zum Sperren, von einem Bericht oder einem Kommentar aus. */
export function sperrenZiel(storyId: string, commentId?: string): string {
  return `/mit-glied/admin/inbox/${storyId}/sperren${commentId ? `?kommentar=${commentId}` : ''}`;
}

/** Warum etwas nicht geklappt hat. Der Schlüssel kommt als `?fehler=` von den Aktionen. */
export const FEHLER: Record<string, string> = {
  grund: 'es fehlt der grund. nichts ist geändert.',
  beides:
    'du hast einen grund geschrieben, den text aber nicht weggenommen. deshalb ist nichts geändert. soll er erscheinen oder stehen bleiben, lass das feld leer.',
  datenbank:
    'das hat nicht geklappt, die datenbank antwortet nicht. nichts ist geändert. probier es gleich nochmal.',
  weg: 'den text gibt es nicht mehr. wer ihn geschrieben hat, hat ihn zurückgezogen oder gelöscht.',
  zustimmung:
    'zu diesem text fehlt die zustimmung. ohne sie darf er nicht erscheinen. nichts ist geändert.',
  ohnekonto: 'zu diesem bericht gibt es kein konto mehr. nichts ist geändert.',
  selbst: 'das ist dein eigenes konto. nichts ist geändert.',
  berichte:
    'die berichte ließen sich nicht löschen. deshalb ist niemand gesperrt und nichts gelöscht. probier es gleich nochmal.',
  halb: 'die berichte sind gelöscht, das konto aber noch nicht. sperr es gleich nochmal, mit einem neuen 2fa-code.',
  protokoll:
    'die entscheidung gilt, steht aber nicht im protokoll. hast du einen grund geschrieben, ist er nicht gespeichert, und wer den text geschrieben hat, sieht ihn nicht.',
};

/** Steht am Feld für den Grund, an beiden Wegen zur Sperre. */
export const SPERRGRUND_HINWEIS =
  'die person liest das genau so in einer mail von uns. sag, was das problem war, zum beispiel: „drei berichte mit drohungen gegen andere.“ schreib nichts rein, was verrät, wer gemeldet hat. der grund steht auch in der blocklist und im protokoll.';

/** Was nach dem Sperren oder Freigeben passiert ist. Der Schlüssel kommt als `?gesperrt=`. */
export const GESPERRT_STAND: Record<string, string> = {
  mail: 'gesperrt. das konto ist gelöscht, und die mail mit dem grund ist raus.',
  ohnemail:
    'gesperrt. das konto ist gelöscht, aber die mail mit dem grund ging nicht raus. fragt jemand nach, findest du den grund in der blocklist.',
  liste: 'gesperrt. ein konto gab es dazu nicht, also ging auch keine mail raus.',
  frei: 'wieder frei. mit der adresse kann man sich neu anmelden. eine mail schicken wir dazu nicht.',
};

type Eintrag = Pick<AdminAuditLogRow, 'action' | 'metadata'>;

export function aktionLabel({ action, metadata }: Eintrag): string {
  return SCHRITT[metadata?.schritt as Schritt] ?? AKTION[action] ?? action;
}

export function zielLabel(ziel: string): string {
  return ZIEL[ziel] ?? ziel;
}

/** Wer gesperrt wurde. Das Konto gibt es nicht mehr, der Clubname steht nur noch hier. */
export function werVon({ metadata }: Pick<Eintrag, 'metadata'>): string | null {
  return typeof metadata?.pseudonym === 'string' ? metadata.pseudonym : null;
}

/** Der Grund, der bei der Entscheidung stand, falls es einen gab. */
export function grundVon({ metadata }: Pick<Eintrag, 'metadata'>): string | null {
  const grund = metadata?.grund ?? metadata?.reason;
  return typeof grund === 'string' && grund ? grund : null;
}

export function adminStand(text: Pick<StoryRow, 'status' | 'approved_at' | 'flags'>): string {
  if (text.status === 'pending' && !zustimmungAn('bericht', text.flags)) {
    return 'wartet auf zustimmung';
  }
  return istHeruntergenommen(text) ? SCHRITT.herunter : (STAND[text.status] ?? text.status);
}

/** Wie Stand und Entscheidungen im Admin heißen, überall gleich. */

import type { AdminAuditLogRow, StoryRow } from '@/lib/supabase/types';
import { istHeruntergenommen } from '../../erfahrungen/neu/story-types';

/**
 * Was außer durchlassen und ablehnen passiert ist. Die Datenbank kennt nur `approve` und
 * `reject`, der genaue Schritt steht in `metadata.schritt`.
 */
export type Schritt = 'herunter' | 'wieder' | 'bleibt' | 'gelesen';

const SCHRITT: Record<Schritt, string> = {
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
const GESPERRT =
  'durchlassen ist gesperrt, weil die seite beim schreiben noch nicht fragt, ob wir einen text zeigen dürfen.';

export const FREIGEBEN_ZU = {
  bericht: `${GESPERRT} so lange wartet er hier, und andere sehen ihn nicht.`,
  kommentare: `${GESPERRT} so lange warten die kommentare hier, und andere sehen sie nicht.`,
};

/** Warum etwas nicht geklappt hat. Der Schlüssel kommt als `?fehler=` von den Aktionen. */
export const FEHLER: Record<string, string> = {
  grund: 'es fehlt der grund. nichts ist geändert.',
  datenbank:
    'das hat nicht geklappt, die datenbank antwortet nicht. nichts ist geändert. probier es gleich nochmal.',
  protokoll:
    'die entscheidung gilt, steht aber nicht im protokoll. hast du einen grund geschrieben, ist er nicht gespeichert.',
};

type Eintrag = Pick<AdminAuditLogRow, 'action' | 'metadata'>;

export function aktionLabel({ action, metadata }: Eintrag): string {
  return SCHRITT[metadata?.schritt as Schritt] ?? AKTION[action] ?? action;
}

export function zielLabel(ziel: string): string {
  return ZIEL[ziel] ?? ziel;
}

/** Der Grund, der bei der Entscheidung stand, falls es einen gab. */
export function grundVon({ metadata }: Pick<Eintrag, 'metadata'>): string | null {
  const grund = metadata?.grund ?? metadata?.reason;
  return typeof grund === 'string' && grund ? grund : null;
}

export function adminStand(text: Pick<StoryRow, 'status' | 'approved_at'>): string {
  return istHeruntergenommen(text) ? SCHRITT.herunter : (STAND[text.status] ?? text.status);
}

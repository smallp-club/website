/**
 * Resonanz: Werte und Typen, die Server UND Client brauchen.
 * Keine Server-Imports hier (wird von Client-Komponenten gelesen).
 */

import type { ReactionKind } from '@/lib/supabase/types';

export const REACTION_KINDS: readonly ReactionKind[] = ['kenn_ich', 'danke', 'regt_an'];
export const REACTION_LABEL: Record<ReactionKind, string> = {
  kenn_ich: 'kenn ich',
  danke: 'danke dir',
  regt_an: 'regt an',
};
export const COMMENT_MIN = 2;
export const COMMENT_MAX = 500;

export interface ResonanceComment {
  id: string;
  pseudonym: string;
  body: string;
  createdAt: string;
  /** Eigener Kommentar, der noch auf Freigabe wartet (nur der Autor sieht ihn). */
  pending: boolean;
  /** Vom Mit-glied selbst, also löschbar. */
  mine: boolean;
  /** Eigener wartender Kommentar von vor der Zustimmung. So kann er nicht erscheinen. */
  ohneZustimmung?: boolean;
  /** Eigener Kommentar, den der Club abgelehnt oder heruntergenommen hat. `grund` fehlt bei alten. */
  weg?: { herunter: boolean; grund: string | null };
}

export interface StoryResonance {
  counts: Record<ReactionKind, number>;
  total: number;
  mine: ReactionKind | null;
  comments: ResonanceComment[];
}

/** Was andere zu einem eigenen Bericht dagelassen haben. Nur Zahlen, nie wer. */
export type Echo = Record<ReactionKind | 'comments', number>;

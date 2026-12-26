import type { ReactionKind } from '@/lib/supabase/types';
import type { ResonanceComment } from '@/lib/members/resonance-shared';
import type { ZustimmungsFehler } from '@/lib/members/zustimmung';

export type ReactionResult =
  | { ok: true; counts: Record<ReactionKind, number>; total: number; mine: ReactionKind | null }
  /** `frage`: Es fehlt noch die Zustimmung. Mit `zustimmung` kam sie unvollständig an. */
  | { ok: false; message?: string; frage?: true; zustimmung?: ZustimmungsFehler };

export type LoeschErgebnis = { ok: true } | { ok: false; message: string };

export type CommentFormState =
  | { status: 'idle' }
  /** `message` steht am Text, `zustimmung` an den Kästchen. Mindestens eins davon ist da. */
  | { status: 'error'; message?: string; zustimmung?: ZustimmungsFehler }
  | { status: 'success'; comment: ResonanceComment; showSuicideStrip: boolean };

export const initialCommentFormState: CommentFormState = { status: 'idle' };

import type { ReactionKind } from '@/lib/supabase/types';
import type { ResonanceComment } from '@/lib/members/resonance-shared';

export type ReactionResult =
  | { ok: true; counts: Record<ReactionKind, number>; total: number; mine: ReactionKind | null }
  | { ok: false; message: string };

export type CommentFormState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; comment: ResonanceComment; showSuicideStrip: boolean };

export const initialCommentFormState: CommentFormState = { status: 'idle' };

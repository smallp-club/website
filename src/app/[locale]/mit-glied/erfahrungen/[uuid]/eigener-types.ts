import type { ZustimmungsFehler } from '@/lib/members/zustimmung';

/** Getrennt von actions.ts, weil Dateien mit 'use server' nur async-Funktionen ausgeben dürfen. */
export type EigenerBerichtState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; message?: string; zustimmung?: ZustimmungsFehler };

export const initialEigenerBerichtState: EigenerBerichtState = { status: 'idle' };

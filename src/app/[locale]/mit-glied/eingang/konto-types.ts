/** Getrennt von actions.ts, weil Dateien mit 'use server' nur async-Funktionen ausgeben dürfen. */
export type RuecknahmeState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; message: string };

export const initialRuecknahmeState: RuecknahmeState = { status: 'idle' };

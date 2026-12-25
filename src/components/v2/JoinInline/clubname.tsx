'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AuthFormState } from '@/app/[locale]/mit-glied/auth-types';

type Sent = Extract<AuthFormState, { status: 'success' }>;

interface Clubname {
  /** Was gerade auf dem Plakat klebt. `null`, solange niemand gewürfelt hat. */
  name: string | null;
  setName: (name: string) => void;
  /** Der Link ist raus. Ab jetzt ändert Würfeln nichts mehr. */
  sent: Sent | null;
  setSent: (sent: Sent | null) => void;
}

const Context = createContext<Clubname | null>(null);

/** Verbindet den Würfel mit dem Mailfeld: Was gewürfelt ist, geht mit dem Formular
 *  raus, und was daraus wurde, steht danach unter dem Plakat. */
export function ClubnameProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const value = useMemo(() => ({ name, setName, sent, setSent }), [name, sent]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Ohne Würfel in der Nähe gibt es keinen Namen, das Mailfeld geht trotzdem. */
export const useClubname = () => useContext(Context);

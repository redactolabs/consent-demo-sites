// The signed-in user and their backend session token, kept in memory only: the demo
// server forgets sessions when it restarts, so persisting them would just resurrect
// dead tokens. See the README for what a real app does.

import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";

import * as api from "./api";
import type { DemoUser } from "./api";

export interface Session {
  sessionToken: string;
  user: DemoUser;
}

interface SessionContextValue {
  session: Session | null;
  /** Called right after a successful login. */
  save: (session: Session) => void;
  /** Ends the session here and, best effort, on the backend. */
  signOut: () => Promise<void>;
  /** Drops the session locally, e.g. after the backend answered 401. */
  forget: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  // Mirrors the state so async callbacks always see the latest session.
  const sessionRef = useRef<Session | null>(null);

  const commit = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      save: commit,
      signOut: async () => {
        const current = sessionRef.current;
        commit(null);
        if (current) await api.logout(current.sessionToken).catch(() => undefined);
      },
      forget: () => commit(null),
    }),
    [session, commit],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside <SessionProvider>.");
  return value;
}

"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { authAPI } from "@/lib/api";
import { readSession, writeSession, SESSION_EVENT, SESSION_STORAGE_KEY, type Session } from "@/lib/session";

interface AuthContextType {
  session: Session | null;
  /** False until the stored session has been read on the client. */
  ready: boolean;
  signIn: (session: Session) => void;
  /** Revokes the refresh token server-side, then clears the local session. */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setSession(readSession());
    sync();
    setReady(true);

    // Same tab: token refreshes / sign-outs from api.ts. Other tabs: the storage event.
    const onStorage = (e: StorageEvent) => e.key === SESSION_STORAGE_KEY && sync();
    window.addEventListener(SESSION_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SESSION_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const signIn = useCallback((s: Session) => writeSession(s), []);

  const signOut = useCallback(async () => {
    const current = readSession();
    writeSession(null);
    if (current) await authAPI.logout(current.refreshToken);
  }, []);

  return <AuthContext.Provider value={{ session, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

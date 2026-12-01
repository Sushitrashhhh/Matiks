"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AuthUser } from "@/types/auth";
import { ApiError, apiLogin, apiMe, apiRegister } from "@/lib/api";

const TOKEN_KEY = "matiks_token";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextState = {
  token: string | null;
  user: AuthUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  /** Re-fetch the profile (e.g. after a game changes the rating). */
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextState | null>(null);

const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const writeToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage unavailable (private mode); the session just won't persist.
  }
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const clear = useCallback(() => {
    writeToken(null);
    setToken(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const hydrate = useCallback(
    async (nextToken: string) => {
      try {
        const me = await apiMe(nextToken);
        setUser(me);
        setToken(nextToken);
        setStatus("authenticated");
      } catch (err) {
        // Only forget the token when the server rejects it — not on network errors.
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
          clear();
        } else {
          setToken(null);
          setUser(null);
          setStatus("unauthenticated");
        }
        throw err;
      }
    },
    [clear],
  );

  useEffect(() => {
    const stored = readToken();
    if (stored) {
      hydrate(stored).catch(() => {});
    } else {
      setStatus("unauthenticated");
    }
  }, [hydrate]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token: newToken } = await apiLogin(email, password);
      writeToken(newToken);
      await hydrate(newToken);
    },
    [hydrate],
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const { token: newToken } = await apiRegister(email, password);
      writeToken(newToken);
      await hydrate(newToken);
    },
    [hydrate],
  );

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      setUser(await apiMe(token));
    } catch {
      // Keep the stale profile; the next refresh will try again.
    }
  }, [token]);

  const value = useMemo(
    () => ({ token, user, status, login, register, logout: clear, refreshUser }),
    [token, user, status, login, register, clear, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};

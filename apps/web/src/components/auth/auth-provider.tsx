"use client";

import type { LoginInput, RegisterInput, UserProfile } from "@repo/contracts";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi, subscribeAuthSync } from "@/lib/api-client";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthContextValue {
  user: UserProfile | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  register: (input: RegisterInput) => Promise<UserProfile>;
  login: (input: LoginInput) => Promise<UserProfile>;
  refreshSession: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    const unsubscribe = subscribeAuthSync((syncedUser) => {
      setUser(syncedUser);
      setStatus(syncedUser ? "authenticated" : "unauthenticated");
    });

    let active = true;

    async function bootstrapSession() {
      const refreshed = await authApi.refresh();
      if (!active) return;

      if (refreshed) {
        setUser(refreshed.user);
        setStatus("authenticated");
      } else {
        setUser(null);
        setStatus("unauthenticated");
      }
    }

    void bootstrapSession();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<UserProfile> => {
    const result = await authApi.register(input);
    setUser(result.user);
    setStatus("authenticated");
    console.info("[auth] Registration completed", { userId: result.user.id });
    return result.user;
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<UserProfile> => {
    const result = await authApi.login(input);
    setUser(result.user);
    setStatus("authenticated");
    console.info("[auth] Login completed", { userId: result.user.id });
    return result.user;
  }, []);

  const refreshSession = useCallback(async (): Promise<UserProfile | null> => {
    const result = await authApi.refresh();
    if (result) {
      setUser(result.user);
      setStatus("authenticated");
      return result.user;
    }

    setUser(null);
    setStatus("unauthenticated");
    return null;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await authApi.logout();
    setUser(null);
    setStatus("unauthenticated");
    console.info("[auth] Logout completed");
  }, []);

  const fetchMe = useCallback(async (): Promise<UserProfile> => {
    const result = await authApi.me();
    setUser(result.user);
    setStatus("authenticated");
    return result.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated" && user !== null,
      register,
      login,
      refreshSession,
      logout,
      fetchMe,
    }),
    [user, status, register, login, refreshSession, logout, fetchMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

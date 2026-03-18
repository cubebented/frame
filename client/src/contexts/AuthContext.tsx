import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { fetchMe, login, register, type AuthUser } from "../api/authApi";

type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: AuthUser };

type AuthContextValue = {
  state: AuthState;
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  /** Update in-memory user + token after a profile change */
  refreshUser: (token: string, user: AuthUser) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    const token = localStorage.getItem("frame.auth.token");
    if (!token) {
      setState({ status: "unauthenticated" });
      return;
    }
    fetchMe()
      .then((user) => setState({ status: "authenticated", user }))
      .catch(() => {
        localStorage.removeItem("frame.auth.token");
        setState({ status: "unauthenticated" });
      });
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const { token, user } = await login(username, password);
    localStorage.setItem("frame.auth.token", token);
    setState({ status: "authenticated", user });
  }, []);

  const signUp = useCallback(async (username: string, email: string, password: string) => {
    const { token, user } = await register(username, email, password);
    localStorage.setItem("frame.auth.token", token);
    setState({ status: "authenticated", user });
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem("frame.auth.token");
    setState({ status: "unauthenticated" });
  }, []);

  const refreshUser = useCallback((token: string, user: AuthUser) => {
    localStorage.setItem("frame.auth.token", token);
    setState({ status: "authenticated", user });
  }, []);

  return (
    <AuthContext.Provider value={{ state, signIn, signUp, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

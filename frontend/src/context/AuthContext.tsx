import React, { createContext, useContext, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { User } from '../types/auth';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = 'todo-auth';

function readStoredAuth(): { user: User | null; token: string | null } {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { user: null, token: null };
  }

  try {
    const parsed = JSON.parse(raw) as { user: User; token: string };
    return { user: parsed.user, token: parsed.token };
  } catch {
    return { user: null, token: null };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [{ user, token }, setAuth] = useState(readStoredAuth());

  const saveAuth = (nextUser: User | null, nextToken: string | null) => {
    setAuth({ user: nextUser, token: nextToken });

    if (nextUser && nextToken) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user: nextUser, token: nextToken }),
      );
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      async login(email: string, password: string) {
        const response = await api.login(email, password);
        saveAuth(response.user, response.accessToken);
      },
      async register(email: string, password: string) {
        const response = await api.register(email, password);
        saveAuth(response.user, response.accessToken);
      },
      logout() {
        saveAuth(null, null);
      },
    }),
    [user, token],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}

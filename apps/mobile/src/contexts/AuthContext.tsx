import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '../services/api';
import { clearTokens, getStoredTokens, storeTokens } from '../storage/token';
import type { User } from '../types/user';


type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchMe(accessToken: string): Promise<User> {
  const response = await api.get<User>('/api/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return response.data;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const restoreSession = useCallback(async () => {
    setIsRestoring(true);
    try {
      const stored = await getStoredTokens();
      if (stored.accessToken) {
        setAccessToken(stored.accessToken);
      }
    } catch {
      await clearTokens();
    } finally {
      setIsRestoring(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const meQuery = useQuery({
    queryKey: ['me', accessToken],
    queryFn: () => fetchMe(accessToken ?? ''),
    enabled: Boolean(accessToken),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.data) {
      setUser(meQuery.data);
    }
  }, [meQuery.data]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const response = await api.post('/api/v1/auth/login', { email, password });
      const { access, refresh } = response.data as { access: string; refresh: string };
      await storeTokens(access, refresh);
      setAccessToken(access);
      await queryClient.invalidateQueries({ queryKey: ['me', accessToken] });
    },
    [queryClient],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const response = await api.post('/api/v1/auth/register', { email, password });
      const { access, refresh, user: createdUser } = response.data as {
        access: string;
        refresh: string;
        user?: User;
      };
      await storeTokens(access, refresh);
      setAccessToken(access);
      if (createdUser) {
        setUser(createdUser);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['me', accessToken] });
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    setUser(null);
    setAccessToken(null);
    await clearTokens();
    queryClient.removeQueries({ queryKey: ['me', accessToken] });
  }, [queryClient]);

  const isLoading = isRestoring || (Boolean(accessToken) && meQuery.isLoading);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      signIn,
      signUp,
      signOut,
    }),
    [user, isLoading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

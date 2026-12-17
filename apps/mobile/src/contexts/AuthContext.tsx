import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { api, setAuthToken, setCsrfToken } from '../services/api';
import { fetchMe } from '../services/user';
import { clearTokens, getStoredTokens, storeTokens } from '../storage/token';
import type { User } from '../types/user';

const isWeb = Platform.OS === 'web';

async function refreshCsrfToken() {
  if (!isWeb) {
    return;
  }
  try {
    const response = await api.get('/api/v1/auth/csrf');
    setCsrfToken((response.data as { csrfToken: string }).csrfToken);
  } catch {
    // No network yet, or backend unreachable - the first mutating
    // request will surface this more usefully than a silent startup call.
  }
}

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const restoreSession = useCallback(async () => {
    setIsRestoring(true);
    try {
      if (isWeb) {
        // There is no local token to restore - a session, if any, lives
        // entirely in the HttpOnly cookie the backend set, invisible to
        // this code. Whether it is still valid is discovered by meQuery
        // below (enabled unconditionally on web).
        await refreshCsrfToken();
        return;
      }
      const stored = await getStoredTokens();
      if (stored.accessToken) {
        setAccessToken(stored.accessToken);
        setAuthToken(stored.accessToken);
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
    queryKey: ['me'],
    queryFn: () => fetchMe(),
    // Web has no local token to gate on - the cookie, if any, is already
    // attached by the browser, so this is how a prior session is found.
    enabled: isWeb || Boolean(accessToken),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.data) {
      setUser(meQuery.data);
    }
  }, [meQuery.data]);

  useEffect(() => {
    if (meQuery.isError) {
      setUser(null);
      setAccessToken(null);
      setAuthToken(null);
      void clearTokens();
    }
  }, [meQuery.isError]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const response = await api.post('/api/v1/auth/login', { email, password });
      const { access, refresh } = response.data as { access: string; refresh: string };
      await storeTokens(access, refresh);
      // On web the real tokens live only in the HttpOnly cookies the
      // response just set; this is just a truthy local flag, never sent
      // anywhere (setAuthToken no-ops on web).
      setAccessToken(isWeb ? 'web-session' : access);
      setAuthToken(access);
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    [queryClient],
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      const response = await api.post('/api/v1/auth/register', {
        email,
        password,
        full_name: fullName,
      });
      const { access, refresh, user: createdUser } = response.data as {
        access: string;
        refresh: string;
        user?: User;
      };
      await storeTokens(access, refresh);
      setAccessToken(isWeb ? 'web-session' : access);
      setAuthToken(access);
      if (createdUser) {
        setUser(createdUser);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    setUser(null);
    setAccessToken(null);
    setAuthToken(null);
    await clearTokens();
    if (isWeb) {
      // JS cannot delete an HttpOnly cookie itself - only the backend
      // response that set it can clear it.
      try {
        await api.post('/api/v1/auth/logout');
      } catch {
        // Already logged out locally either way; an unreachable backend
        // should not block the user from leaving the session.
      }
    }
    queryClient.removeQueries({ queryKey: ['me'] });
  }, [queryClient]);

  const isLoading = isRestoring || ((isWeb || Boolean(accessToken)) && meQuery.isLoading);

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

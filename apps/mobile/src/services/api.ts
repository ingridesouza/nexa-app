import axios, { AxiosRequestHeaders, type AxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';

import { getStoredTokens, storeTokens } from '../storage/token';

const fallbackBaseUrl = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://localhost:8000',
});

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? fallbackBaseUrl ?? 'http://localhost:8000';
const isWeb = Platform.OS === 'web';

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  // Web has no equivalent of expo-secure-store, so the app relies on the
  // HttpOnly auth cookies the backend sets instead (see AuthContext and
  // apps/users/cookies.py on the backend) - the browser only attaches
  // those to same-site requests when this is set.
  withCredentials: true,
});

let authToken: string | null = null;
let csrfToken: string | null = null;

export function setAuthToken(token: string | null) {
  // Web never holds the token in JS-reachable storage or sends it as a
  // header: the HttpOnly cookie is the only transport there, attached
  // automatically by the browser. Native keeps using the header.
  if (isWeb) {
    return;
  }
  authToken = token;
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

const UNSAFE_METHODS = new Set(['post', 'put', 'patch', 'delete']);
/** These start or renew a session, so they neither need nor repair one. */
const SESSION_ROUTES = /\/auth\/(login|register|refresh|csrf)/;

let csrfRequest: Promise<void> | null = null;
let refreshRequest: Promise<boolean> | null = null;

/** One request at a time, however many are waiting for it. */
function fetchCsrfToken(): Promise<void> {
  csrfRequest ??= api
    .get<{ csrfToken: string }>('/api/v1/auth/csrf')
    .then((response) => setCsrfToken(response.data.csrfToken))
    .finally(() => {
      csrfRequest = null;
    });
  return csrfRequest;
}

/** The access token is short-lived; the refresh token gets a new one. */
function refreshSession(): Promise<boolean> {
  refreshRequest ??= (async () => {
    const { refreshToken } = await getStoredTokens();
    if (!isWeb && !refreshToken) {
      return false;
    }
    // On web the refresh token travels in its HttpOnly cookie.
    const response = await api.post<{ access: string }>(
      '/api/v1/auth/refresh',
      isWeb ? {} : { refresh: refreshToken },
    );
    if (refreshToken) {
      await storeTokens(response.data.access, refreshToken);
    }
    setAuthToken(response.data.access);
    return true;
  })()
    .catch(() => false)
    .finally(() => {
      refreshRequest = null;
    });
  return refreshRequest;
}

api.interceptors.request.use(async (config) => {
  if (authToken) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${authToken}`,
    } as AxiosRequestHeaders;
  }
  if (isWeb && config.method && UNSAFE_METHODS.has(config.method)) {
    if (!csrfToken && !SESSION_ROUTES.test(config.url ?? '')) {
      await fetchCsrfToken().catch(() => undefined);
    }
    if (csrfToken) {
      config.headers = {
        ...config.headers,
        'X-CSRFToken': csrfToken,
      } as unknown as AxiosRequestHeaders;
    }
  }
  return config;
});

type RetriableConfig = AxiosRequestConfig & { retried?: boolean };

// A request refused for an old session or an old CSRF token is repaired and
// sent once more, so the person's tap is not lost.
api.interceptors.response.use(undefined, async (error) => {
  const config = error.config as RetriableConfig | undefined;
  if (!config || config.retried || SESSION_ROUTES.test(config.url ?? '')) {
    throw error;
  }
  const status = error.response?.status;
  const retry: RetriableConfig = { ...config, retried: true };
  if (status === 401 && (await refreshSession())) {
    return api.request(retry);
  }
  if (isWeb && status === 403 && String(error.response?.data?.detail).includes('CSRF')) {
    setCsrfToken(null);
    return api.request(retry);
  }
  throw error;
});

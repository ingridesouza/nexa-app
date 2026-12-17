import axios, { AxiosRequestHeaders } from 'axios';
import { Platform } from 'react-native';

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

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${authToken}`,
    } as AxiosRequestHeaders;
  }
  if (isWeb && csrfToken && config.method && UNSAFE_METHODS.has(config.method)) {
    config.headers = {
      ...config.headers,
      'X-CSRFToken': csrfToken,
    } as unknown as AxiosRequestHeaders;
  }
  return config;
});

import axios, { AxiosRequestHeaders } from 'axios';
import { Platform } from 'react-native';

const fallbackBaseUrl = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://localhost:8000',
});

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? fallbackBaseUrl ?? 'http://localhost:8000';

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
});

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${authToken}`,
    } as AxiosRequestHeaders;
  }
  return config;
});

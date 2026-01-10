import axios from 'axios';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
});

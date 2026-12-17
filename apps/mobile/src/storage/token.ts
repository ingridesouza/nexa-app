import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'nexa_access_token';
const REFRESH_TOKEN_KEY = 'nexa_refresh_token';
const isWeb = Platform.OS === 'web';

export type StoredTokens = {
  accessToken: string | null;
  refreshToken: string | null;
};

// expo-secure-store has no web implementation (the browser's equivalent
// is an HttpOnly cookie, which JS cannot read or write by design). On
// web these are no-ops: the session lives entirely in the cookies the
// backend sets, invisible to and untouched by this module.

export async function getStoredTokens(): Promise<StoredTokens> {
  if (isWeb) {
    return { accessToken: null, refreshToken: null };
  }
  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  ]);

  return { accessToken, refreshToken };
}

export async function storeTokens(accessToken: string, refreshToken: string) {
  if (isWeb) {
    return;
  }
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
  ]);
}

export async function clearTokens() {
  if (isWeb) {
    return;
  }
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}

import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_KEY = 'nexa_has_seen_onboarding';

export async function getOnboardingSeen(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ONBOARDING_KEY);
  return value === 'true';
}

export async function setOnboardingSeen(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
}

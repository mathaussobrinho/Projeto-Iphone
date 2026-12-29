import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_KEY_STORAGE_KEY, API_URL_STORAGE_KEY, DEFAULT_API_URL } from '@/constants/config';
import { getEnvApiKey, getEnvApiUrl, normalizeApiUrl } from '@/utils/apiUrl';

export async function loadApiUrl(): Promise<string> {
  const stored = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
  if (stored) {
    return normalizeApiUrl(stored);
  }

  const fromEnv = getEnvApiUrl();
  const fallback = fromEnv || DEFAULT_API_URL;

  if (fallback) {
    await saveApiUrl(fallback);
    return fallback;
  }

  return '';
}

export async function saveApiUrl(value: string): Promise<void> {
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalizeApiUrl(value));
}

export async function loadApiKey(): Promise<string> {
  const stored = await AsyncStorage.getItem(API_KEY_STORAGE_KEY);
  if (stored) {
    return stored;
  }

  const fromEnv = getEnvApiKey();
  if (fromEnv) {
    await saveApiKey(fromEnv);
    return fromEnv;
  }

  return '';
}

export async function saveApiKey(value: string): Promise<void> {
  await AsyncStorage.setItem(API_KEY_STORAGE_KEY, value.trim());
}

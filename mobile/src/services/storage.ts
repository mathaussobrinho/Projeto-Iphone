import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_KEY_STORAGE_KEY, API_URL_STORAGE_KEY, DEFAULT_API_URL } from '@/constants/config';
import { getEnvApiKey, getEnvApiUrl, normalizeApiUrl } from '@/utils/apiUrl';

/** Endereço antigo de rede local (PC em casa). Não funciona fora do Wi-Fi. */
const LEGACY_LAN_API_URL =
  /^http:\/\/(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

export async function loadApiUrl(): Promise<string> {
  const stored = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
  const fallback = getEnvApiUrl() || DEFAULT_API_URL;

  if (stored) {
    const normalized = normalizeApiUrl(stored);
    // Migração: quem já usava o IP do PC em casa passa para a API da VPS
    // automaticamente, para o app funcionar na rua (5G) sem reconfigurar.
    if (LEGACY_LAN_API_URL.test(normalized) && fallback && !LEGACY_LAN_API_URL.test(fallback)) {
      await saveApiUrl(fallback);
      return fallback;
    }
    return normalized;
  }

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

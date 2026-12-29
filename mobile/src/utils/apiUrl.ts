const LOCALHOST_PATTERN = /^(https?:\/\/)?(localhost|127\.0\.0\.1)(:|\/|$)/i;

export function normalizeApiUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function isValidApiUrl(value: string): boolean {
  const normalized = normalizeApiUrl(value);

  if (!normalized) {
    return false;
  }

  try {
    const url = new URL(normalized);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function usesLocalhost(value: string): boolean {
  return LOCALHOST_PATTERN.test(normalizeApiUrl(value));
}

export function getEnvApiUrl(): string {
  return normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL ?? '');
}

export function getEnvApiKey(): string {
  return (process.env.EXPO_PUBLIC_API_KEY ?? '').trim();
}

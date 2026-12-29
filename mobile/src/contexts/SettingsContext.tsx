import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setApiKeyReader } from '@/services/apiFetch';
import { loadApiKey, loadApiUrl, saveApiKey, saveApiUrl } from '@/services/storage';
import { normalizeApiUrl } from '@/utils/apiUrl';

type SettingsContextValue = {
  apiUrl: string;
  apiKey: string;
  isReady: boolean;
  setApiUrl: (value: string) => Promise<void>;
  setApiKey: (value: string) => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [apiUrl, setApiUrlState] = useState('');
  const [apiKey, setApiKeyState] = useState('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    Promise.all([loadApiUrl(), loadApiKey()])
      .then(([url, key]) => {
        if (mounted) {
          setApiUrlState(url);
          setApiKeyState(key);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsReady(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setApiKeyReader(() => apiKey);
  }, [apiKey]);

  const setApiUrl = useCallback(async (value: string) => {
    const normalized = normalizeApiUrl(value);
    await saveApiUrl(normalized);
    setApiUrlState(normalized);
  }, []);

  const setApiKey = useCallback(async (value: string) => {
    const trimmed = value.trim();
    await saveApiKey(trimmed);
    setApiKeyState(trimmed);
  }, []);

  const value = useMemo(
    () => ({
      apiUrl,
      apiKey,
      isReady,
      setApiUrl,
      setApiKey,
    }),
    [apiUrl, apiKey, isReady, setApiUrl, setApiKey],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }

  return context;
}
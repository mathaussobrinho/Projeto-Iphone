import { useCallback, useEffect, useState } from 'react';

import { useSettings } from '@/hooks/useSettings';
import { fetchMonitoringSummary, type MonitoringSummary } from '@/services/monitoringApi';
import { isValidApiUrl } from '@/utils/apiUrl';

const emptySummary: MonitoringSummary = {
  alerts: [],
  digest: '',
  unreadCount: 0,
};

export function useMonitoring() {
  const { apiUrl, isReady } = useSettings();
  const [summary, setSummary] = useState<MonitoringSummary>(emptySummary);
  const [usesApi, setUsesApi] = useState(false);

  const reload = useCallback(async () => {
    if (!isReady || !isValidApiUrl(apiUrl)) {
      setSummary(emptySummary);
      setUsesApi(false);
      return;
    }

    try {
      const remote = await fetchMonitoringSummary(apiUrl);
      setSummary(remote);
      setUsesApi(true);
    } catch {
      setSummary(emptySummary);
      setUsesApi(false);
    }
  }, [apiUrl, isReady]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { summary, usesApi, reload };
}
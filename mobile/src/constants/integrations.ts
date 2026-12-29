import type { IntegrationProvider } from '@/services/integrationsApi';

/** Espelha o catálogo do backend — usado quando a API ainda não respondeu. */
export const INTEGRATION_CATALOG: IntegrationProvider[] = [
  {
    id: 'Strava',
    name: 'Strava',
    description: 'Sincronizar atividades físicas automaticamente.',
    enabled: false,
    connected: false,
    statusMessage: 'Aguardando servidor',
    setupHint:
      'Cadastre um app em strava.com/settings/api e configure ClientId/Secret no appsettings do PC.',
  },
  {
    id: 'Gmail',
    name: 'Gmail',
    description: 'Resumos de e-mails importantes (API oficial Google).',
    enabled: false,
    connected: false,
    statusMessage: 'Aguardando servidor',
    setupHint: 'Use o Google Cloud Console com escopos gmail.readonly.',
  },
  {
    id: 'GoogleCalendar',
    name: 'Google Calendar',
    description: 'Compromissos do dia na rotina.',
    enabled: false,
    connected: false,
    statusMessage: 'Aguardando servidor',
    setupHint: 'Configure OAuth do Calendar API no Google Cloud.',
  },
  {
    id: 'Wellhub',
    name: 'Wellhub',
    description: 'Academias e benefícios corporativos.',
    enabled: false,
    connected: false,
    statusMessage: 'Aguardando servidor',
    setupHint: 'Disponível quando a API oficial for validada para sua conta.',
  },
];
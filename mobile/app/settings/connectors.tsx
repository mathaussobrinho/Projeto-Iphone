import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';

import { Card, PrimaryButton, Screen, SectionHeader, SimulatedBanner } from '@/components';
import { useIntegrations } from '@/hooks/useIntegrations';
import { useSettings } from '@/hooks/useSettings';
import { colors, spacing, typography } from '@/theme';
import { isValidApiUrl } from '@/utils/apiUrl';

export default function ConnectorsScreen() {
  const { apiUrl, isReady } = useSettings();
  const { items, loading, loadError, fromServer, refresh, toggleEnabled, startConnect } =
    useIntegrations(apiUrl, isReady);
  const [connectFeedback, setConnectFeedback] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
      body: JSON.stringify({
        sessionId: '09a7c8',
        location: 'connectors.tsx:mount',
        message: 'connectors screen',
        data: { itemCount: items.length, fromServer, loadError: loadError ?? null },
        timestamp: Date.now(),
        hypothesisId: 'D',
      }),
    }).catch(() => {});
    // #endregion
  }, [items.length, fromServer, loadError]);

  async function handleConnect(providerId: string) {
    if (!isValidApiUrl(apiUrl)) {
      Alert.alert(
        'API não configurada',
        'Em Configurações, salve o endereço http://IP-DO-PC:5080 e teste a conexão.',
      );
      return;
    }

    setBusyId(providerId);
    setConnectFeedback('');
    try {
      const result = await startConnect(providerId);
      setConnectFeedback(result.message);
      // #region agent log
      fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
        body: JSON.stringify({
          sessionId: '09a7c8',
          location: 'connectors.tsx:handleConnect',
          message: 'connect result',
          data: {
            providerId,
            status: result.status,
            hasAuthorizeUrl: Boolean(result.authorizeUrl),
          },
          timestamp: Date.now(),
          hypothesisId: 'G',
        }),
      }).catch(() => {});
      // #endregion
      if (result.authorizeUrl) {
        try {
          await Linking.openURL(result.authorizeUrl);
        } catch {
          Alert.alert('Strava', 'Não foi possível abrir o navegador.');
        }
      } else if (result.setupHint) {
        Alert.alert('Próximo passo', `${result.message}\n\n${result.setupHint}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha ao conectar.';
      setConnectFeedback(message);
      Alert.alert('Conexão', message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen>
      <SectionHeader
        title="Conectores"
        subtitle="Ligue APIs externas (Strava, Gmail, Calendar, Wellhub) ao servidor local."
      />
      <SimulatedBanner message="Conecte provedores ao servidor local e acompanhe o status em tempo real." />

      <Card glow="cyan" style={styles.block}>
        <Text style={styles.label}>Status da API</Text>
        <Text style={styles.help}>
          {fromServer
            ? 'Lista sincronizada com o servidor.'
            : 'Mostrando catálogo offline — confira o endereço da API em Configurações.'}
        </Text>
        {loadError ? <Text style={styles.warning}>{loadError}</Text> : null}
        <PrimaryButton
          label={loading ? 'Atualizando...' : 'Atualizar lista'}
          onPress={() => void refresh()}
          disabled={loading}
        />
        {connectFeedback ? <Text style={styles.feedback}>{connectFeedback}</Text> : null}
      </Card>

      {items.map((provider) => {
        const isBusy = busyId === provider.id;
        const statusColor = provider.connected
          ? colors.success
          : provider.enabled
            ? colors.warning
            : colors.muted;

        return (
          <Card key={provider.id} style={styles.block}>
            <View style={styles.row}>
              <View style={styles.headerText}>
                <Text style={styles.providerName}>{provider.name}</Text>
                <Text style={[styles.badge, { color: statusColor }]}>
                  {provider.connected
                    ? 'Conectado'
                    : provider.enabled
                      ? 'Ligado — falta OAuth'
                      : 'Desligado'}
                </Text>
              </View>
              <Switch
                value={provider.enabled}
                onValueChange={(value) => void toggleEnabled(provider, value)}
                disabled={!fromServer || isBusy}
              />
            </View>
            <Text style={styles.help}>{provider.description}</Text>
            <Text style={styles.caption}>{provider.statusMessage}</Text>
            {provider.setupHint ? (
              <Text style={styles.hint}>{provider.setupHint}</Text>
            ) : null}
            <PrimaryButton
              label={isBusy ? 'Conectando...' : `Conectar ${provider.name}`}
              onPress={() => void handleConnect(provider.id)}
              disabled={isBusy || !fromServer}
            />
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.accent,
  },
  help: {
    ...typography.body,
    color: colors.muted,
  },
  caption: {
    ...typography.caption,
    color: colors.text,
  },
  hint: {
    ...typography.caption,
    color: colors.muted,
    fontStyle: 'italic',
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
  },
  feedback: {
    ...typography.caption,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  providerName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
    fontSize: 18,
  },
  badge: {
    ...typography.caption,
    fontWeight: '600',
  },
});
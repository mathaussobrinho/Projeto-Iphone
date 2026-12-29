import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, PrimaryButton, Screen, SectionHeader, SimulatedBanner } from '@/components';
import { DEFAULT_API_URL } from '@/constants/config';
import { useSettings } from '@/hooks/useSettings';
import { checkApiConnection } from '@/services/api';
import { colors, radius, spacing, typography } from '@/theme';
import { isValidApiUrl, usesLocalhost } from '@/utils/apiUrl';

export default function SettingsScreen() {
  const { apiUrl, apiKey, isReady, setApiUrl, setApiKey } = useSettings();
  const [draft, setDraft] = useState(apiUrl);
  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [feedback, setFeedback] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  useEffect(() => {
    setDraft(apiUrl);
  }, [apiUrl]);

  useEffect(() => {
    setKeyDraft(apiKey);
  }, [apiKey]);

  useEffect(() => {
    if (!isReady || !apiUrl) {
      return;
    }

    let cancelled = false;

    (async () => {
      setIsChecking(true);
      const result = await checkApiConnection(apiUrl);
      if (!cancelled) {
        setFeedback(result.message);
        setIsChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiUrl, isReady]);

  async function handleSave() {
    if (draft && !isValidApiUrl(draft)) {
      setFeedback('Informe um endereço no formato http://192.168.0.10:5080.');
      return;
    }

    await setApiUrl(draft);
    await setApiKey(keyDraft);
    setFeedback('Endereço e chave salvos neste aparelho.');
  }

  async function handleCheck() {
    setIsChecking(true);
    const result = await checkApiConnection(draft || apiUrl);
    setFeedback(result.message);
    setIsChecking(false);
  }

  return (
    <Screen>
      <SectionHeader
        title="Configurações"
        subtitle="Ajuste o endereço da API e acompanhe o que ainda não está ligado."
      />
      <SimulatedBanner message="O endereço já vem preenchido com este computador. Use Testar conexão para confirmar." />

      <Card style={styles.block}>
        <Text style={styles.label}>Endereço da API</Text>
        <Text style={styles.help}>
          No iPhone, use o IPv4 do computador na Wi-Fi. Não use localhost.
        </Text>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder={DEFAULT_API_URL}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        {usesLocalhost(draft) ? (
          <Text style={styles.warning}>
            localhost aponta para o próprio iPhone. Troque pelo IP do computador.
          </Text>
        ) : null}
        <Text style={styles.label}>Chave da API (opcional)</Text>
        <Text style={styles.help}>
          Obrigatória se você definiu ExternalAccess:ApiKey no PC (Muse, túnel). Mesma chave no
          cartão seguro do Grok.
        </Text>
        <TextInput
          value={keyDraft}
          onChangeText={setKeyDraft}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          placeholder="Bearer token"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <PrimaryButton label="Salvar" onPress={handleSave} />
        <PrimaryButton
          label={isChecking ? 'Testando...' : 'Testar conexão'}
          onPress={handleCheck}
          disabled={isChecking}
        />
        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
      </Card>

      <Link href="/settings/connectors" asChild>
        <Pressable accessibilityRole="button">
          <Card style={styles.block}>
            <Text style={styles.label}>Conectores e APIs</Text>
            <Text style={styles.help}>
              Strava, Gmail, Google Calendar e Wellhub — ligar serviços e iniciar conexão com o
              servidor.
            </Text>
            <Text style={styles.linkHint}>Abrir conectores →</Text>
          </Card>
        </Pressable>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    marginTop: spacing.lg,
  },
  label: {
    ...typography.label,
    color: colors.accent,
  },
  help: {
    ...typography.body,
    color: colors.muted,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
  },
  feedback: {
    ...typography.caption,
    color: colors.text,
  },
  linkHint: {
    ...typography.body,
    color: colors.accent,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
});

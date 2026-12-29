import 'react-native-reanimated';
import { DarkTheme, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { GoalsProvider } from '@/contexts/GoalsContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { colors, spacing, typography } from '@/theme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export function ErrorBoundary({ error }: ErrorBoundaryProps) {
  return (
    <View style={styles.errorScreen}>
      <Text style={styles.errorTitle}>O aplicativo encontrou um erro</Text>
      <Text style={styles.errorMessage}>{error.message}</Text>
    </View>
  );
}

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    primary: colors.accent,
  },
};

export default function RootLayout() {
  return (
    <View style={styles.root}>
      <SettingsProvider>
        <GoalsProvider>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.text,
              headerShadowVisible: false,
              contentStyle: { backgroundColor: colors.background },
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="settings/index" options={{ title: 'Configurações' }} />
            <Stack.Screen name="settings/connectors" options={{ title: 'Conectores' }} />
            <Stack.Screen name="routine/workouts" options={{ title: 'Treinos na tela' }} />
            <Stack.Screen name="finance/receivables" options={{ title: 'Contas a receber' }} />
            <Stack.Screen name="goals/[id]" options={{ title: 'Missão' }} />
            <Stack.Screen name="goals/form" options={{ title: 'Missão' }} />
          </Stack>
        </ThemeProvider>
        </GoalsProvider>
      </SettingsProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  errorScreen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  errorTitle: {
    ...typography.heading,
    color: colors.text,
  },
  errorMessage: {
    ...typography.body,
    color: colors.muted,
  },
});

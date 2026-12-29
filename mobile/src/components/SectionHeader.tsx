import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';

type Props = {
  title: string;
  subtitle?: string;
};

export function SectionHeader({ title, subtitle }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.underline}>
        <View style={styles.underlineCyan} />
        <View style={styles.underlineMagenta} />
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.display,
    color: colors.text,
    textShadowColor: colors.neonCyanDim,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  underline: {
    flexDirection: 'row',
    height: 3,
    width: 88,
    gap: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  underlineCyan: {
    flex: 1,
    backgroundColor: colors.neonCyan,
    opacity: 0.9,
  },
  underlineMagenta: {
    flex: 1,
    backgroundColor: colors.neonMagenta,
    opacity: 0.85,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    lineHeight: 22,
  },
});
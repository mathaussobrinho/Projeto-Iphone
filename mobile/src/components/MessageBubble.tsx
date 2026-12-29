import { StyleSheet, Text, View } from 'react-native';

import { colors, neonGlow, radius, spacing, typography } from '@/theme';
import type { ChatMessage } from '@/types';

type Props = {
  message: ChatMessage;
};

export function MessageBubble({ message }: Props) {
  const isUser = message.role === 'user';

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble,
          isUser ? neonGlow(colors.neonMagenta, 'soft') : neonGlow(colors.neonViolet, 'soft'),
        ]}>
        <Text style={styles.text}>{message.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: spacing.md,
  },
  rowUser: {
    alignItems: 'flex-end',
  },
  rowAssistant: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '86%',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    borderWidth: 1,
  },
  userBubble: {
    backgroundColor: colors.userBubble,
    borderColor: colors.userBubbleBorder,
  },
  assistantBubble: {
    backgroundColor: colors.assistantBubble,
    borderColor: colors.borderBright,
  },
  text: {
    ...typography.body,
    color: colors.text,
  },
});
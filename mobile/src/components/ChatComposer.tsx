import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors, neonGlow, radius, spacing } from '@/theme';

import { AppIcon } from './AppIcon';

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onMicPress?: () => void;
  disabled?: boolean;
  recording?: boolean;
  showMic?: boolean;
};

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onMicPress,
  disabled = false,
  recording = false,
  showMic = true,
}: Props) {
  const canSend = value.trim().length > 0 && !disabled;

  return (
    <View style={styles.wrapper}>
      <View style={styles.glowLine} />
      <View style={styles.container}>
        {showMic ? (
          <Pressable
            onPress={onMicPress}
            style={[styles.iconButton, recording && styles.iconRecording]}
            accessibilityLabel="Gravar voz">
            <AppIcon
              name={{ ios: 'mic.fill', android: 'mic', web: 'mic' }}
              color={recording ? colors.background : colors.neonMagenta}
            />
          </Pressable>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Pergunte sobre sua rotina"
          placeholderTextColor={colors.muted}
          style={styles.input}
          editable={!disabled}
          multiline
        />
        <Pressable
          onPress={onSend}
          disabled={!canSend}
          style={[
            styles.sendButton,
            canSend && neonGlow(colors.neonCyan, 'medium'),
            !canSend && styles.sendDisabled,
          ]}
          accessibilityLabel="Enviar mensagem">
          <AppIcon
            name={{ ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' }}
            color={colors.background}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.backgroundElevated,
  },
  glowLine: {
    height: 1,
    backgroundColor: colors.neonCyanDim,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardGlass,
    borderWidth: 1,
    borderColor: colors.neonMagentaDim,
  },
  iconRecording: {
    backgroundColor: colors.warning,
    borderColor: colors.warning,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    backgroundColor: colors.cardGlass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neonCyan,
    borderWidth: 1,
    borderColor: colors.neonCyan,
  },
  sendDisabled: {
    opacity: 0.35,
  },
});
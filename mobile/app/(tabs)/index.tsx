import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/AppIcon';
import { ChatComposer } from '@/components/ChatComposer';
import { MessageBubble } from '@/components/MessageBubble';
import { ASSISTANT_NAME, VOICE_CHAT_ENABLED } from '@/constants/config';
import { useAssistantChat } from '@/hooks/useAssistantChat';
import { useVoiceTurn } from '@/hooks/useVoiceTurn';
import { NeonBackground } from '@/components/NeonBackground';
import { colors, neonGlow, spacing, typography } from '@/theme';
import type { ChatMessage } from '@/types';

export default function AssistantScreen() {
  const { messages, isReady, isProcessing, sendMessage } = useAssistantChat();
  const voice = useVoiceTurn({
    sendMessage,
    isProcessing,
    enabled: VOICE_CHAT_ENABLED,
  });
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  function scrollToTop() {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  function scrollToBottom() {
    listRef.current?.scrollToEnd({ animated: true });
  }

  function handleSend() {
    const text = draft.trim();
    if (!text || isProcessing) {
      return;
    }

    setDraft('');
    void sendMessage(text);
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }

  const isVoiceBusy = VOICE_CHAT_ENABLED && voice.isVoiceBusy;
  const isRecording = VOICE_CHAT_ENABLED && voice.isRecording;

  return (
    <NeonBackground>
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {ASSISTANT_NAME}
          </Text>
          <View style={styles.headerActions}>
            {isReady && messages.length > 1 ? (
              <View style={styles.scrollActions}>
                <Pressable
                  onPress={scrollToTop}
                  style={styles.headerIconButton}
                  accessibilityLabel="Ir para o início da conversa">
                  <AppIcon
                    name={{
                      ios: 'chevron.up',
                      android: 'keyboard_arrow_up',
                      web: 'keyboard_arrow_up',
                    }}
                    color={colors.neonCyan}
                    size={18}
                  />
                </Pressable>
                <View style={styles.scrollDivider} />
                <Pressable
                  onPress={scrollToBottom}
                  style={styles.headerIconButton}
                  accessibilityLabel="Ir para o final da conversa">
                  <AppIcon
                    name={{
                      ios: 'chevron.down',
                      android: 'keyboard_arrow_down',
                      web: 'keyboard_arrow_down',
                    }}
                    color={colors.neonCyan}
                    size={18}
                  />
                </Pressable>
              </View>
            ) : null}
            <Link href="/settings" asChild>
              <Pressable style={styles.settingsButton} accessibilityLabel="Abrir configurações">
                <AppIcon
                  name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }}
                  color={colors.text}
                />
              </Pressable>
            </Link>
          </View>
        </View>

        {!isReady ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.loadingText}>Carregando conversa...</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            contentContainerStyle={styles.list}
            style={styles.listFlex}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          />
        )}

        {isProcessing || isVoiceBusy ? (
          <View style={styles.processing}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.processingText}>
              {isVoiceBusy
                ? voice.voiceHint
                : 'Gerando resposta...'}
            </Text>
          </View>
        ) : null}

        <ChatComposer
          value={draft}
          onChangeText={setDraft}
          onSend={handleSend}
          onMicPress={() => void voice.toggleRecording()}
          disabled={isProcessing || isVoiceBusy || !isReady}
          recording={isRecording}
          showMic={VOICE_CHAT_ENABLED}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
    </NeonBackground>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    ...typography.display,
    color: colors.neonCyan,
    fontSize: 24,
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  scrollActions: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderBright,
    backgroundColor: colors.cardGlass,
    overflow: 'hidden',
  },
  headerIconButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardGlass,
    borderWidth: 1,
    borderColor: colors.borderBright,
    ...neonGlow(colors.neonViolet, 'soft'),
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.caption,
    color: colors.muted,
  },
  listFlex: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  processing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  processingText: {
    ...typography.caption,
    color: colors.muted,
  },
});
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { CONVERSATION_ID_STORAGE_KEY } from '@/constants/config';
import { mockConversation } from '@/data/mock';
import { useSettings } from '@/hooks/useSettings';
import {
  fetchAssistantStatus,
  fetchConversationMessages,
  sendConversationMessage,
} from '@/services/conversationsApi';
import type { ChatMessage } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';

export function useAssistantChat() {
  const { apiUrl, isReady: settingsReady } = useSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [isReady, setIsReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [usesApi, setUsesApi] = useState(false);
  const [ollamaAvailable, setOllamaAvailable] = useState(false);
  useEffect(() => {
    if (!settingsReady) {
      return;
    }

    let cancelled = false;

    (async () => {
      setIsReady(false);
      const storedConversationId =
        (await AsyncStorage.getItem(CONVERSATION_ID_STORAGE_KEY)) ?? undefined;

      if (!isValidApiUrl(apiUrl)) {
        if (!cancelled) {
          setMessages(mockConversation);
          setUsesApi(false);
        }
        return;
      }

      try {
        const status = await fetchAssistantStatus(apiUrl);
        const history = await fetchConversationMessages(apiUrl, storedConversationId);

        if (!cancelled) {
          setOllamaAvailable(status.ollamaAvailable);
          setUsesApi(true);
          setConversationId(storedConversationId);
          setMessages(
            history.length > 0
              ? history
              : [
                  {
                    id: 'intro-assistant',
                    role: 'assistant',
                    text: 'Olá. Em que posso ajudar hoje?',
                    createdAt: new Date().toISOString(),
                    simulated: !status.ollamaAvailable,
                  },
                ],
          );
        }
      } catch {
        if (!cancelled) {
          setMessages(mockConversation);
          setUsesApi(false);
        }
      } finally {
        if (!cancelled) {
          setIsReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiUrl, settingsReady]);

  const sendMessage = useCallback(
    async (text: string): Promise<ChatMessage | null> => {
      const trimmed = text.trim();
      if (!trimmed || isProcessing) {
        return null;
      }

      if (!usesApi || !isValidApiUrl(apiUrl)) {
        const userMessage: ChatMessage = {
          id: `user-${Date.now()}`,
          role: 'user',
          text: trimmed,
          createdAt: new Date().toISOString(),
          simulated: true,
        };
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: 'A API não está acessível. Configure o endereço em Configurações para eu usar seus dados reais.',
          createdAt: new Date().toISOString(),
          simulated: true,
        };
        setMessages((current) => [...current, userMessage, assistantMessage]);
        return assistantMessage;
      }

      const pendingUserId = `user-pending-${Date.now()}`;
      const optimisticUser: ChatMessage = {
        id: pendingUserId,
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
        simulated: false,
      };

      setIsProcessing(true);
      setMessages((current) => [...current, optimisticUser]);
      try {
        const response = await sendConversationMessage(apiUrl, trimmed, conversationId);
        await AsyncStorage.setItem(CONVERSATION_ID_STORAGE_KEY, response.conversationId);
        setConversationId(response.conversationId);
        setOllamaAvailable(response.ollamaAvailable);
        setMessages((current) => [
          ...current.filter((message) => message.id !== pendingUserId),
          response.userMessage,
          response.assistantMessage,
        ]);
        return response.assistantMessage;
      } catch {
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: 'Não consegui falar com a API agora. Confira se o backend está ligado.',
          createdAt: new Date().toISOString(),
          simulated: true,
        };
        setMessages((current) => [
          ...current.filter((message) => message.id !== pendingUserId),
          {
            id: `user-${Date.now()}`,
            role: 'user',
            text: trimmed,
            createdAt: new Date().toISOString(),
            simulated: true,
          },
          assistantMessage,
        ]);
        return assistantMessage;
      } finally {
        setIsProcessing(false);
      }
    },
    [apiUrl, conversationId, isProcessing, usesApi],
  );

  return {
    messages,
    isReady,
    isProcessing,
    usesApi,
    ollamaAvailable,
    sendMessage,
  };
}
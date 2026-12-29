import { apiFetch } from '@/services/apiFetch';
import type { ChatMessage } from '@/types';
import { normalizeApiUrl } from '@/utils/apiUrl';

export type AssistantStatus = {
  ollamaAvailable: boolean;
  provider: string;
};

export type SendMessageResponse = {
  conversationId: string;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  ollamaAvailable: boolean;
  simulated: boolean;
};

function mapMessage(
  message: {
    id: string;
    role: string;
    text: string;
    createdAt: string;
    simulated?: boolean;
  },
  simulatedFallback = false,
): ChatMessage {
  return {
    id: message.id,
    role: message.role === 'assistant' ? 'assistant' : 'user',
    text: message.text,
    createdAt: message.createdAt,
    simulated: message.simulated ?? simulatedFallback,
  };
}

const STATUS_TIMEOUT_MS = 8000;
const MESSAGE_TIMEOUT_MS = 120000;

async function fetchWithTimeout(
  input: string,
  init?: RequestInit,
  timeoutMs = STATUS_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await apiFetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) {
      return body.error;
    }
  } catch {
    // ignore
  }

  return `O servidor respondeu com status ${response.status}.`;
}

export async function fetchAssistantStatus(apiUrl: string): Promise<AssistantStatus> {
  const base = normalizeApiUrl(apiUrl);
  const response = await fetchWithTimeout(`${base}/api/conversations/status`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as AssistantStatus;
}

export async function fetchConversationMessages(
  apiUrl: string,
  conversationId?: string,
): Promise<ChatMessage[]> {
  const base = normalizeApiUrl(apiUrl);
  const query = conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : '';
  const response = await fetchWithTimeout(`${base}/api/conversations/messages${query}`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const payload = (await response.json()) as Array<{
    id: string;
    role: string;
    text: string;
    createdAt: string;
    simulated?: boolean;
  }>;

  return payload.map((message) => mapMessage(message));
}

export async function sendConversationMessage(
  apiUrl: string,
  text: string,
  conversationId?: string,
): Promise<SendMessageResponse> {
  const base = normalizeApiUrl(apiUrl);
  const startedAt = Date.now();
  // #region agent log
  fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
    body: JSON.stringify({
      sessionId: '09a7c8',
      hypothesisId: 'H3',
      location: 'conversationsApi.sendConversationMessage',
      message: 'client-request-start',
      data: { apiHost: base, textLength: text.length, hasConversationId: Boolean(conversationId) },
      timestamp: startedAt,
      runId: 'pre-fix',
    }),
  }).catch(() => {});
  // #endregion
  const response = await fetchWithTimeout(
    `${base}/api/conversations/messages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, conversationId }),
    },
    MESSAGE_TIMEOUT_MS,
  );

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const payload = (await response.json()) as {
    conversationId: string;
    userMessage: { id: string; role: string; text: string; createdAt: string };
    assistantMessage: {
      id: string;
      role: string;
      text: string;
      createdAt: string;
      simulated?: boolean;
    };
    ollamaAvailable: boolean;
    simulated: boolean;
  };

  const result = {
    conversationId: payload.conversationId,
    userMessage: mapMessage(payload.userMessage),
    assistantMessage: mapMessage(payload.assistantMessage, payload.simulated),
    ollamaAvailable: payload.ollamaAvailable,
    simulated: payload.simulated,
  };
  // #region agent log
  fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
    body: JSON.stringify({
      sessionId: '09a7c8',
      hypothesisId: 'H3',
      location: 'conversationsApi.sendConversationMessage',
      message: 'client-request-finished',
      data: {
        durationMs: Date.now() - startedAt,
        ollamaAvailable: result.ollamaAvailable,
        simulated: result.simulated,
        responseChars: result.assistantMessage.text.length,
      },
      timestamp: Date.now(),
      runId: 'pre-fix',
    }),
  }).catch(() => {});
  // #endregion
  return result;
}
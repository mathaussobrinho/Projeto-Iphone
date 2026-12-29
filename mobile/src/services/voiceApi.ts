import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import { apiFetch, authHeaderRecord } from '@/services/apiFetch';
import { normalizeApiUrl } from '@/utils/apiUrl';

function normalizeRecordingUri(uri: string): string {
  if (uri.startsWith('file://')) {
    return uri;
  }
  return `file://${uri}`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

export type VoiceStatus = {
  whisperReady: boolean;
  piperReady: boolean;
  message: string;
};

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

export async function fetchVoiceStatus(apiUrl: string): Promise<VoiceStatus> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/voice/status`);
  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as VoiceStatus;
}

function parseUploadBody(body: string, status: number): string {
  try {
    const json = JSON.parse(body) as { error?: string };
    if (json.error) {
      return json.error;
    }
  } catch {
    // ignore
  }

  return body.trim() || `O servidor respondeu com status ${status}.`;
}

export async function transcribeAudio(apiUrl: string, uri: string): Promise<string> {
  const base = normalizeApiUrl(apiUrl);
  const fileUri = normalizeRecordingUri(uri);
  const name = fileUri.split('/').pop() ?? 'gravacao.m4a';

  let payload: { text: string };

  if (Platform.OS === 'web') {
    const formData = new FormData();
    const blob = await fetch(fileUri).then((response) => response.blob());
    formData.append('audio', blob, name);
    const response = await apiFetch(`${base}/api/voice/transcribe`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      throw new Error(await parseError(response));
    }
    payload = (await response.json()) as { text: string };
  } else {
  const upload = await FileSystem.uploadAsync(`${base}/api/voice/transcribe`, fileUri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: 'audio',
    mimeType: 'audio/mp4',
    headers: authHeaderRecord(),
  });

  // #region agent log
  fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
    body: JSON.stringify({
      sessionId: '09a7c8',
      location: 'voiceApi.ts:transcribeAudio',
      message: 'transcribe-upload',
      data: { status: upload.status, platform: Platform.OS, name },
      timestamp: Date.now(),
      runId: 'voice-fix-formdata',
      hypothesisId: 'V4',
    }),
  }).catch(() => undefined);
  // #endregion

    if (upload.status < 200 || upload.status >= 300) {
      throw new Error(parseUploadBody(upload.body, upload.status));
    }

    payload = JSON.parse(upload.body) as { text: string };
  }

  // #region agent log
  fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
    body: JSON.stringify({
      sessionId: '09a7c8',
      location: 'voiceApi.ts:transcribeAudio',
      message: 'transcribe-ok',
      data: { textLen: payload.text.length },
      timestamp: Date.now(),
      runId: 'voice-fix-formdata',
      hypothesisId: 'V3',
    }),
  }).catch(() => undefined);
  // #endregion

  return payload.text;
}

export async function downloadSpeech(apiUrl: string, text: string): Promise<string> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/voice/speak`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaderRecord() },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const arrayBuffer = await response.arrayBuffer();
  const fileUri = `${FileSystem.cacheDirectory}speech-${Date.now()}.wav`;
  await FileSystem.writeAsStringAsync(fileUri, arrayBufferToBase64(arrayBuffer), {
    encoding: FileSystem.EncodingType.Base64,
  });

  // #region agent log
  fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
    body: JSON.stringify({
      sessionId: '09a7c8',
      location: 'voiceApi.ts:downloadSpeech',
      message: 'speech-saved',
      data: { bytes: arrayBuffer.byteLength, fileUri: fileUri.slice(-40) },
      timestamp: Date.now(),
      runId: 'voice-phase5',
      hypothesisId: 'V5',
    }),
  }).catch(() => undefined);
  // #endregion

  return fileUri;
}
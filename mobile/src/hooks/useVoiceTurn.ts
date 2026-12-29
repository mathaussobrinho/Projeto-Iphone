import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

import { useSettings } from '@/hooks/useSettings';
import { downloadSpeech, fetchVoiceStatus, transcribeAudio } from '@/services/voiceApi';
import { isValidApiUrl } from '@/utils/apiUrl';

type VoiceTurnOptions = {
  sendMessage: (text: string) => Promise<{ text: string } | null>;
  isProcessing: boolean;
  enabled?: boolean;
};

export function useVoiceTurn({
  sendMessage,
  isProcessing,
  enabled = true,
}: VoiceTurnOptions) {
  const { apiUrl } = useSettings();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const player = useAudioPlayer(null);
  const [isVoiceBusy, setIsVoiceBusy] = useState(false);
  const [voiceHint, setVoiceHint] = useState('Toque para gravar e solte para enviar.');
  const isRecording = recorderState.isRecording;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    }).catch(() => undefined);

    // #region agent log
    fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
      body: JSON.stringify({
        sessionId: '09a7c8',
        location: 'useVoiceTurn.ts:mount',
        message: 'expo-audio-ready',
        data: { platform: Platform.OS },
        timestamp: Date.now(),
        runId: 'voice-fix-av',
        hypothesisId: 'V2',
      }),
    }).catch(() => undefined);
    // #endregion
  }, [enabled]);

  const playSpeech = useCallback(
    async (text: string) => {
      if (!isValidApiUrl(apiUrl)) {
        return;
      }

      try {
        const uri = await downloadSpeech(apiUrl, text);
        player.replace({ uri });
        player.play();
      } catch {
        setVoiceHint('Não foi possível reproduzir a voz sintetizada.');
      }
    },
    [apiUrl, player],
  );

  const finishRecording = useCallback(async () => {
    if (!isValidApiUrl(apiUrl)) {
      Alert.alert('API não configurada', 'Configure o endereço da API nas Configurações.');
      await recorder.stop();
      return;
    }

    setIsVoiceBusy(true);
    setVoiceHint('Transcrevendo no computador...');

    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) {
        throw new Error('Gravação vazia.');
      }

      const text = await transcribeAudio(apiUrl, uri);
      setVoiceHint('Enviando para o assistente...');
      const assistant = await sendMessage(text);
      if (assistant?.text) {
        setVoiceHint('Gerando voz da resposta...');
        const voiceStatus = await fetchVoiceStatus(apiUrl);
        if (voiceStatus.piperReady) {
          await playSpeech(assistant.text);
          setVoiceHint('Toque para gravar e solte para enviar.');
        } else {
          setVoiceHint(voiceStatus.message);
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível concluir o fluxo de voz.';
      setVoiceHint(message);
      Alert.alert('Voz indisponível', message);
    } finally {
      setIsVoiceBusy(false);
    }
  }, [apiUrl, playSpeech, recorder, sendMessage]);

  const toggleRecording = useCallback(async () => {
    if (!enabled) {
      return;
    }

    if (isProcessing || isVoiceBusy) {
      return;
    }

    if (Platform.OS === 'web') {
      Alert.alert(
        'Gravação no navegador',
        'Use o Expo Go no iPhone para gravar voz. No navegador o microfone ainda não está ligado.',
      );
      return;
    }

    if (isRecording) {
      await finishRecording();
      return;
    }

    if (!isValidApiUrl(apiUrl)) {
      Alert.alert('API não configurada', 'Configure o endereço da API nas Configurações.');
      return;
    }

    try {
      const status = await fetchVoiceStatus(apiUrl);
      if (!status.whisperReady) {
        Alert.alert('Whisper não pronto', status.message);
        setVoiceHint(status.message);
        return;
      }

      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Microfone', 'Permita o microfone para gravar sua pergunta.');
        return;
      }

      await recorder.prepareToRecordAsync();
      recorder.record();
      setVoiceHint('Gravando... toque novamente para enviar.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível iniciar a gravação.';
      setVoiceHint(message);
      Alert.alert('Erro ao gravar', message);
    }
  }, [apiUrl, enabled, finishRecording, isProcessing, isRecording, isVoiceBusy, recorder]);

  return {
    isRecording,
    isVoiceBusy,
    voiceHint,
    toggleRecording,
    playSpeech,
  };
}
# Whisper local

A transcrição de voz será feita no computador, preferencialmente com `faster-whisper` e aceleração CUDA na RTX 4060.

Fluxo previsto para a Fase 5:

1. O iPhone grava o áudio.
2. O aplicativo envia o arquivo ao backend.
3. O backend transcreve localmente.
4. O texto segue para o assistente.

A API expõe `POST /api/voice/transcribe`. Rode `scripts/setup-voice.ps1` para instalar o `faster-whisper`.

# Síntese de voz local

A primeira opção é o Piper TTS, com voz em português do Brasil (`pt_BR`).

Fluxo previsto para a Fase 5:

1. O assistente produz a resposta em texto.
2. O backend gera o áudio localmente.
3. O iPhone reproduz o arquivo.

A API expõe `POST /api/voice/speak`. O script `scripts/setup-voice.ps1` baixa o Piper e a voz `pt_BR-faber-medium`.

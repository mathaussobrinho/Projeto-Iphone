export const APP_NAME = 'Assistente Pessoal';
export const ASSISTANT_NAME = 'Assistente';
export const API_URL_STORAGE_KEY = 'assistente.apiUrl';
export const API_KEY_STORAGE_KEY = 'assistente.apiKey';
export const GOALS_STORAGE_KEY = 'assistente.goals';
export const GOAL_COVERS_STORAGE_KEY = 'assistente.goalCovers';
export const CONVERSATION_ID_STORAGE_KEY = 'assistente.conversationId';
export const DEFAULT_API_PORT = 5080;

export const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.18.36:5080';

export const PHASE_ONE_NOTICE =
  'Modo offline: estes dados vêm só do aparelho até a API responder.';

/** Gravação, transcrição e TTS no app — ligar quando a Fase 5 estiver estável. */
export const VOICE_CHAT_ENABLED = false;

import { isValidApiUrl, normalizeApiUrl } from '@/utils/apiUrl';

export type ConnectionCheckResult = {
  ok: boolean;
  message: string;
};

export async function checkApiConnection(apiUrl: string): Promise<ConnectionCheckResult> {
  const normalized = normalizeApiUrl(apiUrl);

  if (!isValidApiUrl(normalized)) {
    return {
      ok: false,
      message: 'Informe um endereço válido, como https://api.mathaus.site.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${normalized}/health`, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        message:
          response.status === 503
            ? 'A API respondeu, mas o PostgreSQL não está acessível. Confira se o banco está ligado.'
            : `O servidor respondeu com status ${response.status}.`,
      };
    }

    return {
      ok: true,
      message: 'Conexão com a API estabelecida.',
    };
  } catch {
    return {
      ok: false,
      message:
        'Não foi possível alcançar a API. Confira sua internet (Wi-Fi ou 5G) e se o endereço é https://api.mathaus.site.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

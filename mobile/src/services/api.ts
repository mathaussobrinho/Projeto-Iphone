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
      message: 'Informe um endereço válido, como http://192.168.0.10:5080.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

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
        'Não foi possível alcançar a API. Confira o IP do computador, a porta 5080 e se os dois aparelhos estão na mesma rede.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

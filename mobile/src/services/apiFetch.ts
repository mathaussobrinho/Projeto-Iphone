type ApiKeyReader = () => string;

let readApiKey: ApiKeyReader = () => '';

export function setApiKeyReader(reader: ApiKeyReader) {
  readApiKey = reader;
}

export function getConfiguredApiKey(): string {
  return readApiKey().trim();
}

export function authHeaderRecord(): Record<string, string> {
  const key = getConfiguredApiKey();
  return key ? { Authorization: `Bearer ${key}` } : {};
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const key = readApiKey().trim();
  const headers = new Headers(init?.headers);
  if (key) {
    headers.set('Authorization', `Bearer ${key}`);
  }

  return fetch(input, {
    ...init,
    headers,
  });
}
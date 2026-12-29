# API

A API REST sobe com ASP.NET Core em `http://0.0.0.0:5080`.

## Convenções

- Base local: `http://<IP-DO-COMPUTADOR>:5080`
- Health check: `GET /health` (sem autenticação)
- Documentação OpenAPI: `GET /openapi.json` (sem autenticação)
- Prefixo dos recursos: `/api`
- JSON em camelCase

## Acesso externo (Muse / túnel)

Em `appsettings.Development.json` (não commitar):

```json
"ExternalAccess": {
  "ApiKey": "sua-chave-longa-aleatoria"
}
```

- Se `ApiKey` estiver **vazia**, a API segue aberta na rede (como antes).
- Se estiver **preenchida**, todas as rotas `/api/*` exigem `Authorization: Bearer <ApiKey>`.
- Exceções: `/health`, `/openapi.json`, `GET/POST /api/integrations/strava/callback`.

No app: **Configurações** → campo **Chave da API** (mesmo valor).
- Validação de entrada em todos os endpoints
- Erros com contrato único, sem vazar dado sensível

## Endpoints no ar

- `GET /health` — responde `200` quando o PostgreSQL aceita conexão.
- `GET /api/goals` — lista as metas do usuário local com progresso calculado no servidor.
- `GET /api/goals/{id}` — detalhe de uma meta.
- `POST /api/goals` — cria meta.
- `PUT /api/goals/{id}` — atualiza meta.
- `DELETE /api/goals/{id}` — remove meta.
- `GET /api/finance/summary` — saldo e totais do mês: `incomeMonth` = `incomeManualMonth` + `receivableMonth` (CR com vencimento no mês); `remainingMonth` usa esse total.
- `GET /api/finance/transactions` — movimentações financeiras.

## Assistente (Fase 4)

- `GET /api/conversations/status` — informa se o Ollama está acessível.
- `GET /api/conversations/messages` — histórico da conversa.
- `POST /api/conversations/messages` — envia mensagem; a resposta usa Ollama quando disponível e sempre injeta metas/finanças reais no contexto.

## Voz (Fase 5)

Requer `scripts/setup-voice.ps1` (Whisper + Piper no PC).

- `GET /api/voice/status` — `whisperReady` / `piperReady`.
- `POST /api/voice/transcribe` — multipart campo `audio`; devolve `{ "text": "..." }`.
- `POST /api/voice/speak` — JSON `{ "text": "..." }`; responde `audio/wav`.

## Saúde e rotina (Fase 6)

- `GET /health` — inclui `apiBuild` (ex.: `strava-sync-20251219-v3`) e `builtAtUtc`.
- `GET /api/health-data/activities` — histórico de atividades.
- `POST /api/health-data/activities` — cria atividade manual (201); corpo: `name`, `type`, `durationMinutes`, `date`, opcional `distanceKm`, `calories`, `externalId`, `externalSource`.
- `POST /api/health-data/sync/strava` — sync Strava; resposta: `imported`, `updated`, `skipped`, `fetchedFromStrava`, `windowStart`, `apiBuild`, `stravaError`, `scanned[]` (`stravaId`, `date`, `name`).
- `PATCH /api/health-data/activities/{id}` — ajusta duração/calorias/distância.
- `DELETE /api/health-data/activities/{id}` — remove atividade (204); 404 `{"error":"not found"}`. Se tinha `externalId` do Strava, o sync não reimporta.
- `GET /api/health-data/summary` — treinos na semana e dias sem treinar.
- `GET /api/routine/today` — checklist do dia + hábitos.
- `GET /api/routine/habits` — hábitos com progresso semanal.
- `POST /api/routine/habits/{id}/toggle-today` — marca/desmarca hábito no dia.

## Integrações (Fase 7)

- `GET /api/integrations` — Strava, Gmail, Calendar, Wellhub (status no banco).
- `PUT /api/integrations/{providerId}/enabled` — JSON `{ "enabled": true }`.

## Monitoramento (Fase 8)

- `GET /api/monitoring/summary` — alertas calculados + digesto para o assistente.
- `POST /api/monitoring/refresh` — grava alertas em `Notifications`.
- `POST /api/monitoring/notifications/{id}/read` — marca como lida.

## Como subir

A senha do PostgreSQL fica em `backend/Assistente.API/appsettings.Development.json`, fora do Git. O modelo está em `appsettings.Development.json.example`.

```powershell
cd backend
dotnet run --project Assistente.API
```

No iPhone, o endereço usa o IPv4 do computador, nunca `localhost`.
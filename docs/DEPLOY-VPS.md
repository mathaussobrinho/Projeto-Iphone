# Deploy na VPS (209.50.241.220)

- **URL pública:** https://api.mathaus.site  
- **Path no servidor:** `/opt/assistente`  
- **Containers:** `assistente-api-1`, `assistente-db-1` (após próximo deploy com `name: assistente`)

## Subir / atualizar

```powershell
.\scripts\deploy-assistente-vps.ps1
```

Usa `appsettings.Development.json` local (ApiKey + Strava) e grava `.env` só na VPS.

## Celular (Expo Go)

Desenvolvimento local: API no PC (`http://192.168.18.36:5080` no `mobile/.env`), `npx expo start` na mesma Wi‑Fi ou `--tunnel` fora de casa.

Para dados na VPS em qualquer rede, altere no app (Configurações) ou no `.env`:

```env
EXPO_PUBLIC_API_URL=https://api.mathaus.site
EXPO_PUBLIC_API_KEY=<mesma chave do appsettings Development>
```

## Strava

Redirect URI no painel Strava:  
`https://api.mathaus.site/api/integrations/strava/callback`

## Migrar dados do PC → VPS

Com PostgreSQL local ligado e `appsettings.Development.json` válido:

```powershell
.\scripts\migrate-db-to-vps.ps1
```

Faz `pg_dump` (SQL), recria o banco no container da VPS e reinicia a API.

## Observações

- Banco Postgres **dedicado** no compose (volume `assistente_pg`), separado do Postgres da VPS.
- Assistente de voz/Ollama na VPS **não** está instalado; chat pode falhar até configurar IA remota.
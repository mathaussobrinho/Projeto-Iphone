# Muse + API via Tailscale

O conector do **Muse** não consegue usar túnel rápido `trycloudflare.com` (403 nos IPs do provedor). A API continua na sua rede Tailscale.

## No Muse (chat)

1. Escolha **“Vou pela rota do Tailscale, sigo o passo a passo”**.
2. Conecte o dispositivo do Muse à **mesma tailnet** (`mathausdev@`).
3. No conector **Assistente Api**:
   - **URL base:** `http://100.99.161.56:5080`
   - **Chave da API:** valor de `BEARER_TOKEN` em `muse-handoff.local.txt`
   - **OpenAPI:** `http://100.99.161.56:5080/openapi.json`
4. Teste: `GET /health` (sem token), depois `GET /api/goals` (com Bearer).

## No PC (já feito)

- Tailscale instalado e logado (`desktop-2gitbmv`, `100.99.161.56`).
- API escutando em `0.0.0.0:5080` com `ExternalAccess:ApiKey` em `appsettings.Development.json`.

Subir API:

```powershell
cd backend\Assistente.API
$env:ASPNETCORE_ENVIRONMENT = "Development"
Remove-Item Env:ExternalAccess__ApiKey -ErrorAction SilentlyContinue
dotnet run
```

## HTTPS opcional (Tailscale Serve)

Ative uma vez: [enable Serve for this node](https://login.tailscale.com/f/serve?node=nzpVhkCrBf11CNTRL), depois:

```powershell
tailscale serve --bg --yes 5080
tailscale serve status
```

Use a URL `https://...ts.net` que o `serve status` mostrar como base URL no Muse.
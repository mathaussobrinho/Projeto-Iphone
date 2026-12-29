# Assistente.API

Camada HTTP do backend.

Escuta em `http://0.0.0.0:5080`. O health check é `GET /health`.

A connection string fica em `appsettings.Development.json`, fora do Git. Copie o exemplo e coloque a senha do PostgreSQL.

```powershell
dotnet run --project Assistente.API
```

# Instalação

## Pré-requisitos da Fase 1

- Node.js 22.13 ou superior
- npm
- Expo Go no iPhone, compatível com SDK 58
- Computador e iPhone na mesma rede Wi-Fi
- Permissão de Rede Local para o Expo Go

## Aplicativo

```powershell
cd mobile
npm install
npx expo start
```

No iPhone, abra o Expo Go e leia o QR Code com a câmera.

## Endereço da API

1. No computador, execute `ipconfig` e anote o IPv4 da Wi-Fi.
2. No aplicativo, abra Configurações.
3. Informe `http://SEU-IP:5080`.
4. Não use `localhost` no iPhone.

O teste de conexão chama `GET /health`. Ele só passa quando a API está no ar e o PostgreSQL responde.

## Backend

1. Inicie o serviço `postgresql-x64-18`.
2. Copie `backend/Assistente.API/appsettings.Development.json.example` para `appsettings.Development.json` e coloque a senha do usuário `postgres`.
3. Crie o banco `assistente` se ele ainda não existir.
4. Suba a API:

```powershell
cd backend
dotnet run --project Assistente.API
```

A API escuta em `0.0.0.0:5080` e aplica a migration na inicialização.

Ao fazer login no Windows, o atalho `Assistente Backend` na pasta Inicializar sobe o PostgreSQL e a API automaticamente. O aplicativo já preenche `http://192.168.18.36:5080` sozinho.

## Ollama (Fase 4)

```powershell
winget install Ollama.Ollama
ollama pull qwen3.5:4b
```

Com o Ollama ligado, o chat do app usa o modelo local. Sem Ollama, o assistente ainda responde com fatos do banco, marcados como sem modelo de linguagem.

## Voz (Fase 5)

No repositório:

```powershell
.\scripts\setup-voice.ps1
```

Isso cria o `.venv` com `faster-whisper` e baixa o Piper com voz em português. Depois reinicie a API. No iPhone, toque no microfone na aba Assistente: gravar → transcrever → resposta → áudio.

## Rede local

- A API escuta em `0.0.0.0`, não apenas em `127.0.0.1`.
- O firewall precisa liberar a porta TCP 5080 na rede local, inclusive se o perfil da rede estiver como Pública.
- Não exponha o backend à internet nesta fase.

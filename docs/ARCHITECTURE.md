# Arquitetura

## Visão geral

O iPhone executa o aplicativo Expo. O computador pessoal executa a API, o banco e, nas fases seguintes, a inteligência artificial local.

```text
iPhone (Expo Go)
  -> REST na rede Wi-Fi
Computador pessoal
  -> ASP.NET Core API
  -> Serviços de negócio
  -> PostgreSQL
  -> Ollama / Whisper / Piper (fases posteriores)
```

O aplicativo nunca deve usar `localhost` para alcançar o backend do computador. O endereço da API fica centralizado e pode ser alterado em Configurações.

## Separação do repositório

- `mobile/`: aplicativo React Native com Expo.
- `backend/`: API em camadas.
- `ai/`: artefatos e instruções de Whisper, TTS e modelos.
- `database/`: scripts e espaço para migrations.
- `docs/`: documentação técnica.

## Camadas do backend

- `Assistente.API`: HTTP, validação de entrada e contratos.
- `Assistente.Application`: casos de uso.
- `Assistente.Domain`: entidades e regras.
- `Assistente.Infrastructure`: EF Core, PostgreSQL e persistência.
- `Assistente.AI`: provedores de modelo, começando pelo Ollama.
- `Assistente.Integrations`: Strava, Gmail, Calendar e Wellhub.

Controllers não acessam o banco diretamente. Telas não concentram regra de negócio. Cálculos de metas e finanças pertencem ao backend.

## Fase atual

A Fase 4 adiciona o assistente: `Assistente.AI` com Ollama, histórico em PostgreSQL e contexto montado a partir de metas e finanças reais antes de cada resposta. Voz e integrações entram nas fases seguintes.

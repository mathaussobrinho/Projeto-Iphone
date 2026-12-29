# Assistente.AI

Provedores de inteligência artificial desacoplados da API.

- `OllamaChatProvider`: modelo local via HTTP.
- `DataGroundedChatProvider`: respostas factuais quando o Ollama está desligado.
- `CompositeChatProvider`: tenta Ollama e cai para dados reais.

A configuração fica em `AI:Ollama` no `appsettings.Development.json`.
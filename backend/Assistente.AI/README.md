# Assistente.AI

Provedores de inteligência artificial desacoplados da API.

- `GroqChatProvider`: IA na nuvem via Groq (plano gratuito), padrão. Funciona
  de qualquer lugar, inclusive com o app no iPhone pelo 5G.
- `OllamaChatProvider`: modelo local via HTTP, opcional e desligado por padrão.
- `DataGroundedChatProvider`: respostas factuais quando a IA está fora.
- `CompositeChatProvider`: tenta o provedor configurado e cai para dados reais.

## Configuração

A chave da Groq vem **só de variável de ambiente no servidor** — nunca do
repo, nunca do app mobile:

```bash
GROQ_API_KEY=...        # no .env da VPS (ver infra/.env.example)
GROQ_MODEL=llama-3.3-70b-versatile   # opcional
```

Para voltar ao Ollama local: `AI__Provider=Ollama` e `AI__Ollama__Enabled=true`.

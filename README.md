# Assistente Pessoal Inteligente

Assistente pessoal local para iPhone, com conversa, metas, finanças, saúde e rotina. A primeira fase prioriza funcionamento local e gratuito, sem APIs pagas, hospedagem ou publicação na App Store.

## Estado atual

**Fase 1 — estrutura inicial.**

O aplicativo abre no Expo Go, navega entre as áreas principais e permite configurar o endereço da API. Os números, conversas e indicadores exibidos são dados fictícios para visualização.

Ainda não estão ligados:

- backend ASP.NET Core
- PostgreSQL
- inteligência artificial
- voz
- integrações externas

## Como executar

Requisito: Node.js 22.13 ou superior.

```powershell
cd mobile
npm install
npx expo start
```

1. Instale o Expo Go no iPhone.
2. Deixe o iPhone e o computador na mesma Wi-Fi.
3. Abra o Expo Go e leia o QR Code.
4. Autorize Rede Local se o iOS pedir.

Instruções detalhadas: [docs/INSTALLATION.md](docs/INSTALLATION.md)

## Como abrir no iPhone

O Expo Go da App Store precisa ser compatível com SDK 58. No iPhone, use a câmera para ler o QR Code mostrado pelo `npx expo start`.

## O que já funciona

- Navegação entre Assistente, Metas, Financeiro, Saúde e Rotina
- Tela de conversa com campo de texto, envio e microfone
- Configurações com endereço editável da API
- Tema escuro
- Dados de demonstração nas telas dos módulos

## O que ainda está simulado

- Histórico e respostas do assistente
- Indicadores de metas, finanças, saúde e rotina
- Botão de microfone
- Teste de conexão com a API

Esses itens estão sinalizados na interface.

## Próxima etapa

Fase 2: backend ASP.NET Core, PostgreSQL, migrations, health check e leitura de dados reais pelo iPhone.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Banco de dados](docs/DATABASE.md)
- [API](docs/API.md)
- [Instalação](docs/INSTALLATION.md)
- [Roadmap](docs/ROADMAP.md)

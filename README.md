# Assistente Pessoal Inteligente

Assistente pessoal local para iPhone, com conversa, metas, finanças, saúde e rotina. A primeira fase prioriza funcionamento local e gratuito, sem APIs pagas, hospedagem ou publicação na App Store.

## Usar no iPhone na rua (5G), sem conta de desenvolvedor

O app roda no **Expo Go** e já aponta para a API da VPS (`https://api.mathaus.site`), então os dados vêm de lá no Wi-Fi ou no 5G.

**Parte do iPhone (só isso):**

1. Instale o **Expo Go** da App Store e entre com sua conta gratuita do Expo.
2. Abra o projeto pelo QR Code do túnel (abaixo) ou, depois de publicar o update, pela lista de projetos do Expo Go logado na mesma conta.
3. Na primeira abertura, em **Configurações**, confira o endereço `https://api.mathaus.site`, cole a chave da API se o servidor pedir, toque em **Salvar** e **Testar conexão**.

**No PC, uma vez:**

```powershell
cd mobile
npm install
npx eas-cli@latest login
npm run update:configure
```

O `update:configure` cria o projeto no EAS e grava o `projectId`/`updates.url` no `app.json` — commite esse arquivo depois.

**Abrir com o PC ligado (túnel, funciona no 5G):**

```powershell
cd mobile
npm run start:tunnel
```

Escaneie o QR Code com a câmera do iPhone.

**Abrir sem o PC ligado (EAS Update):**

```powershell
cd mobile
npm run update -- --message "descricao da versao"
```

Depois abra o projeto no Expo Go logado na mesma conta. Só bibliotecas compatíveis com o Expo Go funcionam nesse modo — que é o caso atual do app.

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

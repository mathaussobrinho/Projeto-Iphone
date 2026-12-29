# Banco de dados

O banco previsto é o PostgreSQL local, acessado com Entity Framework Core.

## Entidades iniciais

- User
- UserSettings
- Goal
- GoalCategory
- GoalProgress
- FinancialAccount
- FinancialTransaction
- FinancialCategory
- Activity
- Habit
- HabitRecord
- Notification
- Conversation
- ConversationMessage
- Integration
- IntegrationToken
- SynchronizationLog

## Regras

- Toda informação pessoal pertence a um usuário.
- Identificadores devem ser consistentes.
- Datas de criação e atualização devem ser registradas.
- Tokens e dados sensíveis devem ser protegidos.
- A primeira versão pode ter um único usuário, mas o isolamento por usuário já deve existir.

## Estado atual

O schema inicial e a migration `Initial` ficam em `backend/Assistente.Infrastructure/Migrations`. A API aplica a migration e cria o usuário local na inicialização, quando o PostgreSQL está acessível.

# Assistente.Infrastructure

Acesso ao PostgreSQL com Entity Framework Core.

- `AppDbContext`: entidades, timestamps e isolamento por usuário.
- `Migrations`: schema inicial.
- `DatabaseInitializer`: aplica a migration e cria o usuário local.

A connection string vem da configuração da API. A senha não fica no repositório.

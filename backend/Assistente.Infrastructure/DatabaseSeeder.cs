using Assistente.Application.Goals;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure;

public static class DatabaseSeeder
{
    private static readonly string[] GoalCategoryNames =
    [
        "Financeira",
        "Saúde",
        "Atividade física",
        "Profissional",
        "Estudos",
        "Pessoal",
        "Personalizada",
    ];

    public static async Task SeedAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        if (!await db.Users.AnyAsync(user => user.Id == LocalIdentity.UserId, cancellationToken))
        {
            db.Users.Add(new User
            {
                Id = LocalIdentity.UserId,
                DisplayName = "Usuário local",
                Email = "local@assistente.local",
                Settings = new UserSettings
                {
                    UserId = LocalIdentity.UserId,
                    Currency = "BRL",
                    TimeZone = "America/Sao_Paulo",
                },
            });
        }

        var existingCategories = await db.GoalCategories.Select(category => category.Name).ToListAsync(cancellationToken);
        foreach (var name in GoalCategoryNames.Except(existingCategories))
        {
            db.GoalCategories.Add(new GoalCategory { Name = name });
        }

        await db.SaveChangesAsync(cancellationToken);

        await SeedGoalsAsync(db, cancellationToken);
        await SeedFinanceAsync(db, cancellationToken);
        await SeedWellnessAsync(db, cancellationToken);
    }

    private static async Task SeedGoalsAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        if (await db.Goals.AnyAsync(goal => goal.UserId == LocalIdentity.UserId, cancellationToken))
        {
            return;
        }

        var categories = await db.GoalCategories.ToDictionaryAsync(category => category.Name, cancellationToken);
        var today = GoalMetricsCalculator.TodayInSaoPaulo();

        var samples = new[]
        {
            new
            {
                Name = "Comprar o carro",
                Description = "Juntar R$ 60.000 para comprar o carro.",
                Category = "Financeira",
                Unit = "BRL",
                Target = 60000m,
                Current = 16800m,
                Start = new DateOnly(2026, 12, 1),
                End = new DateOnly(2027, 1, 31),
            },
            new
            {
                Name = "Treinar 4 vezes por semana",
                Description = "Manter frequência semanal de atividade física.",
                Category = "Atividade física",
                Unit = "treinos",
                Target = 32m,
                Current = 9m,
                Start = new DateOnly(2026, 12, 1),
                End = new DateOnly(2027, 1, 31),
            },
        };

        foreach (var sample in samples)
        {
            var metrics = GoalMetricsCalculator.Calculate(
                new GoalMetricsInput(sample.Target, sample.Current, sample.Start, sample.End),
                today);

            db.Goals.Add(new Goal
            {
                UserId = LocalIdentity.UserId,
                CategoryId = categories[sample.Category].Id,
                Name = sample.Name,
                Description = sample.Description,
                Unit = sample.Unit,
                TargetValue = sample.Target,
                CurrentValue = sample.Current,
                StartDate = sample.Start,
                EndDate = sample.End,
                Status = metrics.Status,
            });
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task SeedFinanceAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        if (await db.FinancialAccounts.AnyAsync(account => account.UserId == LocalIdentity.UserId, cancellationToken))
        {
            return;
        }

        var account = new FinancialAccount
        {
            UserId = LocalIdentity.UserId,
            Name = "Conta principal",
            OpeningBalance = 9076.62m,
        };

        db.FinancialAccounts.Add(account);

        var categories = new[]
        {
            new FinancialCategory { UserId = LocalIdentity.UserId, Name = "Receita", Kind = TransactionType.Income },
            new FinancialCategory { UserId = LocalIdentity.UserId, Name = "Moradia", Kind = TransactionType.Expense },
            new FinancialCategory { UserId = LocalIdentity.UserId, Name = "Economia", Kind = TransactionType.Saving },
            new FinancialCategory { UserId = LocalIdentity.UserId, Name = "Alimentação", Kind = TransactionType.Expense },
        };

        db.FinancialCategories.AddRange(categories);
        await db.SaveChangesAsync(cancellationToken);

        var categoryMap = categories.ToDictionary(category => category.Name, category => category.Id);
        db.FinancialTransactions.AddRange(
            new FinancialTransaction
            {
                UserId = LocalIdentity.UserId,
                AccountId = account.Id,
                CategoryId = categoryMap["Receita"],
                Title = "Salário",
                Amount = 8200m,
                Type = TransactionType.Income,
                OccurredOn = new DateOnly(2026, 12, 5),
            },
            new FinancialTransaction
            {
                UserId = LocalIdentity.UserId,
                AccountId = account.Id,
                CategoryId = categoryMap["Moradia"],
                Title = "Aluguel",
                Amount = 2200m,
                Type = TransactionType.Expense,
                OccurredOn = new DateOnly(2026, 12, 6),
            },
            new FinancialTransaction
            {
                UserId = LocalIdentity.UserId,
                AccountId = account.Id,
                CategoryId = categoryMap["Economia"],
                Title = "Aporte na reserva",
                Amount = 2100m,
                Type = TransactionType.Saving,
                OccurredOn = new DateOnly(2026, 12, 7),
            },
            new FinancialTransaction
            {
                UserId = LocalIdentity.UserId,
                AccountId = account.Id,
                CategoryId = categoryMap["Alimentação"],
                Title = "Mercado",
                Amount = 486.9m,
                Type = TransactionType.Expense,
                OccurredOn = new DateOnly(2026, 12, 12),
            });

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task SeedWellnessAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        if (!await db.Activities.AnyAsync(activity => activity.UserId == LocalIdentity.UserId, cancellationToken))
        {
            db.Activities.AddRange(
                new Activity
                {
                    UserId = LocalIdentity.UserId,
                    Name = "Musculação",
                    Type = "Academia",
                    DurationMinutes = 62,
                    Calories = 410,
                    OccurredOn = new DateOnly(2026, 12, 16),
                },
                new Activity
                {
                    UserId = LocalIdentity.UserId,
                    Name = "Corrida leve",
                    Type = "Corrida",
                    DurationMinutes = 34,
                    DistanceKm = 5.2m,
                    Calories = 360,
                    OccurredOn = new DateOnly(2026, 12, 14),
                });
        }

        if (!await db.Habits.AnyAsync(habit => habit.UserId == LocalIdentity.UserId, cancellationToken))
        {
            var today = new DateOnly(2026, 12, 18);
            var weekStart = today.AddDays(-(int)today.DayOfWeek + 1);
            if (today.DayOfWeek == DayOfWeek.Sunday)
            {
                weekStart = today.AddDays(-6);
            }

            var train = new Habit
            {
                UserId = LocalIdentity.UserId,
                Name = "Treinar",
                WeeklyTarget = 4,
            };
            var water = new Habit
            {
                UserId = LocalIdentity.UserId,
                Name = "Beber água",
                WeeklyTarget = 7,
            };
            var financeHabit = new Habit
            {
                UserId = LocalIdentity.UserId,
                Name = "Revisar gastos",
                WeeklyTarget = 3,
            };

            db.Habits.AddRange(train, water, financeHabit);
            await db.SaveChangesAsync(cancellationToken);

            db.HabitRecords.AddRange(
                new HabitRecord { HabitId = train.Id, RecordedOn = weekStart, Completed = true },
                new HabitRecord { HabitId = train.Id, RecordedOn = weekStart.AddDays(2), Completed = true },
                new HabitRecord { HabitId = water.Id, RecordedOn = today.AddDays(-1), Completed = true },
                new HabitRecord { HabitId = water.Id, RecordedOn = today, Completed = true },
                new HabitRecord { HabitId = financeHabit.Id, RecordedOn = weekStart.AddDays(1), Completed = true });
        }

        await SeedDefaultReceivablesAsync(db, cancellationToken);

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task SeedDefaultReceivablesAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        var userId = LocalIdentity.UserId;
        var titles = await db.AccountReceivables
            .Where(receivable => receivable.UserId == userId)
            .Select(receivable => receivable.Title)
            .ToListAsync(cancellationToken);

        var seeds = new[]
        {
            new AccountReceivable
            {
                UserId = userId,
                Title = "Lote vendido",
                Kind = ReceivableKind.Installments,
                Amount = 1000m,
                DayOfMonth = 10,
                TotalInstallments = 32,
                PaidInstallments = 4,
                FirstDueDate = new DateOnly(2026, 9, 10),
                SortOrder = 0,
            },
            new AccountReceivable
            {
                UserId = userId,
                Title = "Lote nacional",
                Kind = ReceivableKind.Installments,
                Amount = 750m,
                DayOfMonth = 10,
                TotalInstallments = 50,
                PaidInstallments = 31,
                FirstDueDate = new DateOnly(2024, 7, 10),
                SortOrder = 1,
            },
            new AccountReceivable
            {
                UserId = userId,
                Title = "Entrada pós-nacional",
                Kind = ReceivableKind.OneTime,
                Amount = 10000m,
                DayOfMonth = 10,
                FirstDueDate = new DateOnly(2028, 8, 10),
                ExpectedDate = new DateOnly(2028, 8, 10),
                SortOrder = 2,
            },
        };

        foreach (var seed in seeds)
        {
            if (titles.Contains(seed.Title, StringComparer.OrdinalIgnoreCase))
            {
                continue;
            }

            db.AccountReceivables.Add(seed);
        }
    }
}

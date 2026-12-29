using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<UserSettings> UserSettings => Set<UserSettings>();

    public DbSet<GoalCategory> GoalCategories => Set<GoalCategory>();

    public DbSet<Goal> Goals => Set<Goal>();

    public DbSet<GoalProgress> GoalProgressEntries => Set<GoalProgress>();

    public DbSet<FinancialCategory> FinancialCategories => Set<FinancialCategory>();

    public DbSet<FinancialAccount> FinancialAccounts => Set<FinancialAccount>();

    public DbSet<FinancialTransaction> FinancialTransactions => Set<FinancialTransaction>();

    public DbSet<FixedExpense> FixedExpenses => Set<FixedExpense>();

    public DbSet<AccountReceivable> AccountReceivables => Set<AccountReceivable>();

    public DbSet<FinanceMonthSnapshot> FinanceMonthSnapshots => Set<FinanceMonthSnapshot>();

    public DbSet<RoutineWorkoutMenuItem> RoutineWorkoutMenuItems => Set<RoutineWorkoutMenuItem>();

    public DbSet<WeightMeasurement> WeightMeasurements => Set<WeightMeasurement>();

    public DbSet<Activity> Activities => Set<Activity>();

    public DbSet<StravaIgnoredActivity> StravaIgnoredActivities => Set<StravaIgnoredActivity>();

    public DbSet<Habit> Habits => Set<Habit>();

    public DbSet<HabitRecord> HabitRecords => Set<HabitRecord>();

    public DbSet<Notification> Notifications => Set<Notification>();

    public DbSet<Conversation> Conversations => Set<Conversation>();

    public DbSet<ConversationMessage> ConversationMessages => Set<ConversationMessage>();

    public DbSet<Integration> Integrations => Set<Integration>();

    public DbSet<IntegrationToken> IntegrationTokens => Set<IntegrationToken>();

    public DbSet<SynchronizationLog> SynchronizationLogs => Set<SynchronizationLog>();

    public override int SaveChanges()
    {
        TouchTimestamps();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        TouchTimestamps();
        return base.SaveChangesAsync(cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(user => user.Email).IsUnique();
            entity.Property(user => user.DisplayName).HasMaxLength(120);
            entity.Property(user => user.Email).HasMaxLength(200);
            entity.HasOne(user => user.Settings)
                .WithOne(settings => settings.User)
                .HasForeignKey<UserSettings>(settings => settings.UserId);
        });

        modelBuilder.Entity<GoalCategory>().Property(category => category.Name).HasMaxLength(80);
        modelBuilder.Entity<Goal>(entity =>
        {
            entity.Property(goal => goal.Name).HasMaxLength(160);
            entity.Property(goal => goal.Unit).HasMaxLength(40);
            entity.HasIndex(goal => goal.UserId);
            entity.HasOne(goal => goal.User).WithMany().HasForeignKey(goal => goal.UserId);
            entity.HasOne(goal => goal.Category).WithMany().HasForeignKey(goal => goal.CategoryId);
        });

        modelBuilder.Entity<FinancialCategory>(entity =>
        {
            entity.Property(category => category.Name).HasMaxLength(80);
            entity.HasOne(category => category.User).WithMany().HasForeignKey(category => category.UserId);
        });

        modelBuilder.Entity<FinancialAccount>(entity =>
        {
            entity.Property(account => account.Name).HasMaxLength(120);
            entity.HasOne(account => account.User).WithMany().HasForeignKey(account => account.UserId);
        });

        modelBuilder.Entity<FinancialTransaction>(entity =>
        {
            entity.Property(transaction => transaction.Title).HasMaxLength(160);
            entity.HasIndex(transaction => transaction.UserId);
            entity.HasOne(transaction => transaction.User).WithMany().HasForeignKey(transaction => transaction.UserId);
            entity.HasOne(transaction => transaction.Account).WithMany().HasForeignKey(transaction => transaction.AccountId);
            entity.HasOne(transaction => transaction.Category).WithMany().HasForeignKey(transaction => transaction.CategoryId);
        });

        modelBuilder.Entity<FixedExpense>(entity =>
        {
            entity.Property(expense => expense.Title).HasMaxLength(160);
            entity.HasIndex(expense => new { expense.UserId, expense.Title }).IsUnique();
            entity.HasOne(expense => expense.User).WithMany().HasForeignKey(expense => expense.UserId);
        });

        modelBuilder.Entity<AccountReceivable>(entity =>
        {
            entity.Property(receivable => receivable.Title).HasMaxLength(160);
            entity.HasIndex(receivable => receivable.UserId);
            entity.HasOne(receivable => receivable.User).WithMany().HasForeignKey(receivable => receivable.UserId);
        });

        modelBuilder.Entity<FinanceMonthSnapshot>(entity =>
        {
            entity.HasIndex(snapshot => new { snapshot.UserId, snapshot.Year, snapshot.Month }).IsUnique();
            entity.HasOne(snapshot => snapshot.User).WithMany().HasForeignKey(snapshot => snapshot.UserId);
        });

        modelBuilder.Entity<RoutineWorkoutMenuItem>(entity =>
        {
            entity.Property(item => item.WorkoutType).HasMaxLength(80);
            entity.HasIndex(item => new { item.UserId, item.WorkoutType }).IsUnique();
            entity.HasOne(item => item.User).WithMany().HasForeignKey(item => item.UserId);
        });

        modelBuilder.Entity<WeightMeasurement>(entity =>
        {
            entity.HasIndex(measurement => new { measurement.UserId, measurement.RecordedOn }).IsUnique();
            entity.HasOne(measurement => measurement.User).WithMany().HasForeignKey(measurement => measurement.UserId);
        });

        modelBuilder.Entity<Activity>(entity =>
        {
            entity.Property(activity => activity.Name).HasMaxLength(160);
            entity.Property(activity => activity.ExternalSource).HasMaxLength(32);
            entity.Property(activity => activity.ExternalId).HasMaxLength(64);
            entity.HasIndex(activity => new { activity.UserId, activity.ExternalSource, activity.ExternalId });
            entity.HasOne(activity => activity.User).WithMany().HasForeignKey(activity => activity.UserId);
        });

        modelBuilder.Entity<StravaIgnoredActivity>(entity =>
        {
            entity.Property(item => item.ExternalId).HasMaxLength(64);
            entity.HasIndex(item => new { item.UserId, item.ExternalId }).IsUnique();
            entity.HasOne(item => item.User).WithMany().HasForeignKey(item => item.UserId);
        });

        modelBuilder.Entity<Habit>(entity =>
        {
            entity.Property(habit => habit.Name).HasMaxLength(160);
            entity.HasOne(habit => habit.User).WithMany().HasForeignKey(habit => habit.UserId);
        });

        modelBuilder.Entity<HabitRecord>()
            .HasOne(record => record.Habit)
            .WithMany(habit => habit.Records)
            .HasForeignKey(record => record.HabitId);

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.Property(notification => notification.Title).HasMaxLength(160);
            entity.HasOne(notification => notification.User).WithMany().HasForeignKey(notification => notification.UserId);
        });

        modelBuilder.Entity<Conversation>(entity =>
        {
            entity.Property(conversation => conversation.Title).HasMaxLength(160);
            entity.HasOne(conversation => conversation.User).WithMany().HasForeignKey(conversation => conversation.UserId);
        });

        modelBuilder.Entity<ConversationMessage>()
            .HasOne(message => message.Conversation)
            .WithMany(conversation => conversation.Messages)
            .HasForeignKey(message => message.ConversationId);

        modelBuilder.Entity<Integration>(entity =>
        {
            entity.HasIndex(integration => new { integration.UserId, integration.Provider }).IsUnique();
            entity.HasOne(integration => integration.User).WithMany().HasForeignKey(integration => integration.UserId);
            entity.HasOne(integration => integration.Token)
                .WithOne(token => token.Integration)
                .HasForeignKey<IntegrationToken>(token => token.IntegrationId);
        });

        modelBuilder.Entity<SynchronizationLog>()
            .HasOne(log => log.User)
            .WithMany()
            .HasForeignKey(log => log.UserId);

        foreach (var property in modelBuilder.Model.GetEntityTypes().SelectMany(entity => entity.GetProperties()))
        {
            if (property.ClrType == typeof(decimal) || property.ClrType == typeof(decimal?))
            {
                property.SetPrecision(18);
                property.SetScale(2);
            }
        }
    }

    private void TouchTimestamps()
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                if (entry.Entity.Id == Guid.Empty)
                {
                    entry.Entity.Id = Guid.NewGuid();
                }

                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }
    }
}

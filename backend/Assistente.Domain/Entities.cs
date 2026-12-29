namespace Assistente.Domain;

public sealed class User : AuditableEntity
{
    public string DisplayName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public UserSettings? Settings { get; set; }
}

public sealed class UserSettings : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Currency { get; set; } = "BRL";

    public string TimeZone { get; set; } = "America/Sao_Paulo";

    public decimal? HeightCm { get; set; }

    public decimal? WeightKg { get; set; }

    public decimal? BodyFatPercent { get; set; }

    public decimal? WaistCm { get; set; }

    public int WeeklyWorkoutTarget { get; set; } = 4;

    public int WorkoutReminderAfterDays { get; set; } = 3;
}

public sealed class WeightMeasurement : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public decimal WeightKg { get; set; }

    public DateOnly RecordedOn { get; set; }
}

public sealed class GoalCategory : AuditableEntity
{
    public string Name { get; set; } = string.Empty;
}

public sealed class Goal : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public Guid? CategoryId { get; set; }

    public GoalCategory? Category { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string Unit { get; set; } = "BRL";

    public decimal TargetValue { get; set; }

    public decimal CurrentValue { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public GoalStatus Status { get; set; }

    public string? CoverPath { get; set; }

    public ICollection<GoalProgress> ProgressEntries { get; set; } = new List<GoalProgress>();
}

public sealed class GoalProgress : AuditableEntity
{
    public Guid GoalId { get; set; }

    public Goal Goal { get; set; } = null!;

    public decimal Value { get; set; }

    public DateOnly RecordedOn { get; set; }

    public string? Note { get; set; }
}

public sealed class FinancialCategory : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    public TransactionType Kind { get; set; }
}

public sealed class FinancialAccount : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    public decimal OpeningBalance { get; set; }
}

public sealed class FinancialTransaction : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public Guid AccountId { get; set; }

    public FinancialAccount Account { get; set; } = null!;

    public Guid? CategoryId { get; set; }

    public FinancialCategory? Category { get; set; }

    public string Title { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public TransactionType Type { get; set; }

    public DateOnly OccurredOn { get; set; }
}

public sealed class FixedExpense : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Title { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public int SortOrder { get; set; }
}

public sealed class AccountReceivable : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Title { get; set; } = string.Empty;

    public ReceivableKind Kind { get; set; }

    public decimal Amount { get; set; }

    public int DayOfMonth { get; set; }

    public int? TotalInstallments { get; set; }

    public int PaidInstallments { get; set; }

    public DateOnly FirstDueDate { get; set; }

    public DateOnly? EndDate { get; set; }

    public DateOnly? ExpectedDate { get; set; }

    public bool IsSettled { get; set; }

    /// <summary>Último registro de parcela/recebimento (máx. 1 por mês civil).</summary>
    public DateOnly? LastPaymentRecordedOn { get; set; }

    public int SortOrder { get; set; }
}

public sealed class FinanceMonthSnapshot : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public int Year { get; set; }

    public int Month { get; set; }

    public decimal? IncomeAmount { get; set; }

    public decimal? SavedAmount { get; set; }
}

public sealed class RoutineWorkoutMenuItem : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string WorkoutType { get; set; } = string.Empty;

    public int SortOrder { get; set; }
}

public sealed class Activity : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    public string Type { get; set; } = string.Empty;

    public int DurationMinutes { get; set; }

    public decimal? DistanceKm { get; set; }

    public int? Calories { get; set; }

    public DateOnly OccurredOn { get; set; }

    public string? ExternalSource { get; set; }

    public string? ExternalId { get; set; }
}

/// <summary>IDs externos do Strava que o usuário removeu localmente e não devem voltar no sync.</summary>
public sealed class StravaIgnoredActivity : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string ExternalId { get; set; } = string.Empty;
}

public sealed class Habit : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    public int WeeklyTarget { get; set; }

    public ICollection<HabitRecord> Records { get; set; } = new List<HabitRecord>();
}

public sealed class HabitRecord : AuditableEntity
{
    public Guid HabitId { get; set; }

    public Habit Habit { get; set; } = null!;

    public DateOnly RecordedOn { get; set; }

    public bool Completed { get; set; }
}

public sealed class Notification : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Title { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public DateTimeOffset? ReadAt { get; set; }
}

public sealed class Conversation : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string Title { get; set; } = string.Empty;

    public ICollection<ConversationMessage> Messages { get; set; } = new List<ConversationMessage>();
}

public sealed class ConversationMessage : AuditableEntity
{
    public Guid ConversationId { get; set; }

    public Conversation Conversation { get; set; } = null!;

    public MessageRole Role { get; set; }

    public string Text { get; set; } = string.Empty;
}

public sealed class Integration : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public IntegrationProvider Provider { get; set; }

    public bool Enabled { get; set; }

    public IntegrationToken? Token { get; set; }
}

public sealed class IntegrationToken : AuditableEntity
{
    public Guid IntegrationId { get; set; }

    public Integration Integration { get; set; } = null!;

    public string ProtectedValue { get; set; } = string.Empty;

    public DateTimeOffset? ExpiresAt { get; set; }
}

public sealed class SynchronizationLog : AuditableEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public IntegrationProvider Provider { get; set; }

    public bool Succeeded { get; set; }

    public string? Detail { get; set; }
}

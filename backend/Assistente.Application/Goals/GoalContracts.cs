namespace Assistente.Application.Goals;

public sealed record GoalDto(
    string Id,
    string Name,
    string Description,
    string Category,
    string Unit,
    decimal StartValue,
    decimal TargetValue,
    decimal CurrentValue,
    string StartDate,
    string EndDate,
    string Status,
    string? CoverUri,
    decimal RemainingValue,
    int PercentComplete,
    int DaysRemaining,
    decimal DailyNeeded,
    decimal WeeklyNeeded,
    string ProjectedCompletion);

public sealed record GoalUpsertRequest(
    string Name,
    string Description,
    string Category,
    string Unit,
    decimal TargetValue,
    decimal CurrentValue,
    string StartDate,
    string EndDate,
    string? CoverUri);

public sealed record FinanceSummaryDto(
    decimal Balance,
    decimal IncomeMonth,
    decimal IncomeManualMonth,
    decimal ExpenseMonth,
    decimal SavedMonth,
    decimal RemainingMonth,
    decimal ReceivableMonth);

public sealed record FinanceTransactionDto(
    string Id,
    string Title,
    string Category,
    decimal Amount,
    string Type,
    string Date);

public sealed record FixedExpenseDto(string Id, string Title, decimal Amount);

public sealed record UpdateFinanceSummaryRequest(
    decimal? Balance,
    decimal? IncomeMonth,
    decimal? SavedMonth);

public sealed record CreateFixedExpenseRequest(string Title, decimal Amount = 0);

public sealed record UpdateFixedExpenseRequest(decimal Amount);

public interface IGoalsService
{
    Task<IReadOnlyList<GoalDto>> ListAsync(CancellationToken cancellationToken);

    Task<GoalDto?> GetAsync(Guid id, CancellationToken cancellationToken);

    Task<GoalDto> CreateAsync(GoalUpsertRequest request, CancellationToken cancellationToken);

    Task<GoalDto?> UpdateAsync(Guid id, GoalUpsertRequest request, CancellationToken cancellationToken);

    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken);
}

public interface IFinanceService
{
    Task<FinanceSummaryDto> GetSummaryAsync(CancellationToken cancellationToken);

    Task<IReadOnlyList<FinanceTransactionDto>> ListTransactionsAsync(CancellationToken cancellationToken);

    Task<FinanceSummaryDto?> UpdateSummaryAsync(
        UpdateFinanceSummaryRequest request,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<FixedExpenseDto>> ListFixedExpensesAsync(CancellationToken cancellationToken);

    Task<FixedExpenseDto?> UpdateFixedExpenseAsync(
        Guid id,
        UpdateFixedExpenseRequest request,
        CancellationToken cancellationToken);

    Task<FixedExpenseDto> CreateFixedExpenseAsync(
        CreateFixedExpenseRequest request,
        CancellationToken cancellationToken);

    Task<bool> DeleteFixedExpenseAsync(Guid id, CancellationToken cancellationToken);

    Task<IReadOnlyList<Finance.ReceivableDto>> ListReceivablesAsync(CancellationToken cancellationToken);

    Task<Finance.ReceivableDto> CreateReceivableAsync(
        Finance.UpsertReceivableRequest request,
        CancellationToken cancellationToken);

    Task<Finance.ReceivableDto?> UpdateReceivableAsync(
        Guid id,
        Finance.UpsertReceivableRequest request,
        CancellationToken cancellationToken);

    Task<bool> DeleteReceivableAsync(Guid id, CancellationToken cancellationToken);

    Task<Finance.ReceivableDto?> RegisterReceivablePaymentAsync(Guid id, CancellationToken cancellationToken);
}
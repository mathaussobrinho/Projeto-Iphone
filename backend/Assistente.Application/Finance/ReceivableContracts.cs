namespace Assistente.Application.Finance;

public sealed record ReceivableDto(
    string Id,
    string Title,
    string Kind,
    decimal Amount,
    int DayOfMonth,
    int? TotalInstallments,
    int PaidInstallments,
    string FirstDueDate,
    string? EndDate,
    string? ExpectedDate,
    bool IsSettled,
    bool IsActive,
    string? NextDueDate,
    int? RemainingInstallments,
    string ProgressLabel,
    string? LastPaymentRecordedOn,
    bool CanRegisterPayment);

public sealed record UpsertReceivableRequest(
    string Title,
    string Kind,
    decimal Amount,
    int DayOfMonth,
    int? TotalInstallments,
    int PaidInstallments,
    string FirstDueDate,
    string? EndDate,
    string? ExpectedDate,
    bool? IsSettled);
using Assistente.Application.Finance;
using Assistente.Application.Goals;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Finance;

public sealed partial class FinanceService
{
    public async Task<IReadOnlyList<ReceivableDto>> ListReceivablesAsync(CancellationToken cancellationToken)
    {
        var today = GoalMetricsCalculator.TodayInSaoPaulo();
        var items = await _db.AccountReceivables
            .AsNoTracking()
            .Where(receivable => receivable.UserId == LocalIdentity.UserId)
            .OrderBy(receivable => receivable.SortOrder)
            .ThenBy(receivable => receivable.Title)
            .ToListAsync(cancellationToken);

        return items.Select(item => MapReceivable(item, today)).ToList();
    }

    public async Task<ReceivableDto> CreateReceivableAsync(
        UpsertReceivableRequest request,
        CancellationToken cancellationToken)
    {
        var entity = new AccountReceivable { UserId = LocalIdentity.UserId };
        ApplyReceivableRequest(entity, request);

        var maxSort = await _db.AccountReceivables
            .Where(receivable => receivable.UserId == LocalIdentity.UserId)
            .Select(receivable => (int?)receivable.SortOrder)
            .MaxAsync(cancellationToken) ?? -1;

        entity.SortOrder = maxSort + 1;
        _db.AccountReceivables.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);

        return MapReceivable(entity, GoalMetricsCalculator.TodayInSaoPaulo());
    }

    public async Task<ReceivableDto?> UpdateReceivableAsync(
        Guid id,
        UpsertReceivableRequest request,
        CancellationToken cancellationToken)
    {
        var entity = await _db.AccountReceivables
            .FirstOrDefaultAsync(
                item => item.Id == id && item.UserId == LocalIdentity.UserId,
                cancellationToken);

        if (entity is null)
        {
            return null;
        }

        ApplyReceivableRequest(entity, request);
        await _db.SaveChangesAsync(cancellationToken);
        return MapReceivable(entity, GoalMetricsCalculator.TodayInSaoPaulo());
    }

    public async Task<bool> DeleteReceivableAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await _db.AccountReceivables
            .FirstOrDefaultAsync(
                item => item.Id == id && item.UserId == LocalIdentity.UserId,
                cancellationToken);

        if (entity is null)
        {
            return false;
        }

        _db.AccountReceivables.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<ReceivableDto?> RegisterReceivablePaymentAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await _db.AccountReceivables
            .FirstOrDefaultAsync(
                item => item.Id == id && item.UserId == LocalIdentity.UserId,
                cancellationToken);

        if (entity is null)
        {
            return null;
        }

        var today = GoalMetricsCalculator.TodayInSaoPaulo();
        if (!CanRegisterPayment(entity, today))
        {
            if (PaymentRecordedThisMonth(entity, today))
            {
                throw new ArgumentException("Já registrou recebimento neste mês para esta conta.");
            }

            throw new ArgumentException("Não há parcela ou recebimento pendente para registrar.");
        }

        switch (entity.Kind)
        {
            case ReceivableKind.Installments:
                entity.PaidInstallments++;
                break;
            case ReceivableKind.OneTime:
                entity.IsSettled = true;
                break;
            default:
                throw new ArgumentException("Contas recorrentes não usam registro de parcela; ajuste as datas se necessário.");
        }

        entity.LastPaymentRecordedOn = today;
        await _db.SaveChangesAsync(cancellationToken);
        return MapReceivable(entity, today);
    }

    private void ApplyReceivableRequest(AccountReceivable entity, UpsertReceivableRequest request)
    {
        var title = request.Title.Trim();
        if (title.Length == 0)
        {
            throw new ArgumentException("Informe o nome da conta a receber.");
        }

        if (title.Length > 120)
        {
            throw new ArgumentException("O nome pode ter no máximo 120 caracteres.");
        }

        var kind = ParseKind(request.Kind);
        var amount = decimal.Round(Math.Max(0, request.Amount), 2, MidpointRounding.AwayFromZero);

        entity.Title = title;
        entity.Kind = kind;
        entity.Amount = amount;

        switch (kind)
        {
            case ReceivableKind.Installments:
                if (request.TotalInstallments is null or <= 0)
                {
                    throw new ArgumentException("Informe o total de parcelas.");
                }

                var paid = Math.Max(0, request.PaidInstallments);
                if (paid > request.TotalInstallments)
                {
                    throw new ArgumentException("Parcelas pagas não pode ser maior que o total.");
                }

                entity.TotalInstallments = request.TotalInstallments;
                entity.PaidInstallments = paid;
                entity.DayOfMonth = ClampDayOfMonth(request.DayOfMonth);
                entity.FirstDueDate = ParseDate(request.FirstDueDate, "primeiro vencimento");
                entity.EndDate = null;
                entity.ExpectedDate = null;
                entity.IsSettled = false;
                break;

            case ReceivableKind.Recurring:
                entity.DayOfMonth = ClampDayOfMonth(request.DayOfMonth);
                entity.FirstDueDate = ParseDate(request.FirstDueDate, "início");
                entity.EndDate = ParseOptionalDate(request.EndDate);
                if (entity.EndDate is { } end && end < entity.FirstDueDate)
                {
                    throw new ArgumentException("Data de término deve ser após o início.");
                }

                entity.TotalInstallments = null;
                entity.PaidInstallments = 0;
                entity.ExpectedDate = null;
                entity.IsSettled = false;
                break;

            case ReceivableKind.OneTime:
                entity.ExpectedDate = ParseOptionalDate(request.ExpectedDate)
                    ?? throw new ArgumentException("Informe a data prevista de entrada.");
                entity.FirstDueDate = entity.ExpectedDate.Value;
                entity.DayOfMonth = entity.ExpectedDate.Value.Day;
                entity.TotalInstallments = null;
                entity.PaidInstallments = 0;
                entity.EndDate = null;
                entity.IsSettled = request.IsSettled ?? false;
                break;
        }
    }

    private static ReceivableDto MapReceivable(AccountReceivable item, DateOnly today)
    {
        var next = ReceivableScheduleCalculator.NextDueDate(item);
        var active = ReceivableScheduleCalculator.IsActive(item, today);
        int? remaining = item.Kind == ReceivableKind.Installments && item.TotalInstallments is > 0
            ? item.TotalInstallments - item.PaidInstallments
            : null;

        var progress = item.Kind switch
        {
            ReceivableKind.Installments =>
                $"{item.PaidInstallments}/{item.TotalInstallments} parcelas",
            ReceivableKind.Recurring => item.EndDate is null
                ? $"Todo dia {item.DayOfMonth} (sem término)"
                : $"Todo dia {item.DayOfMonth} até {item.EndDate:dd/MM/yyyy}",
            ReceivableKind.OneTime => item.IsSettled
                ? "Recebido"
                : $"Previsto em {item.ExpectedDate:dd/MM/yyyy}",
            _ => string.Empty,
        };

        return new ReceivableDto(
            item.Id.ToString(),
            item.Title,
            KindToApi(item.Kind),
            decimal.Round(item.Amount, 2, MidpointRounding.AwayFromZero),
            item.DayOfMonth,
            item.TotalInstallments,
            item.PaidInstallments,
            item.FirstDueDate.ToString("yyyy-MM-dd"),
            item.EndDate?.ToString("yyyy-MM-dd"),
            item.ExpectedDate?.ToString("yyyy-MM-dd"),
            item.IsSettled,
            active,
            next?.ToString("yyyy-MM-dd"),
            remaining,
            progress,
            item.LastPaymentRecordedOn?.ToString("yyyy-MM-dd"),
            CanRegisterPayment(item, today));
    }

    private static bool PaymentRecordedThisMonth(AccountReceivable item, DateOnly today) =>
        item.LastPaymentRecordedOn is { } last
        && last.Year == today.Year
        && last.Month == today.Month;

    private static bool CanRegisterPayment(AccountReceivable item, DateOnly today)
    {
        if (PaymentRecordedThisMonth(item, today))
        {
            return false;
        }

        return item.Kind switch
        {
            ReceivableKind.Installments => item.TotalInstallments is > 0
                && item.PaidInstallments < item.TotalInstallments,
            ReceivableKind.OneTime => !item.IsSettled,
            _ => false,
        };
    }

    private static ReceivableKind ParseKind(string raw)
    {
        return raw.Trim().ToLowerInvariant() switch
        {
            "installments" or "parcelado" or "parcelas" => ReceivableKind.Installments,
            "recurring" or "recorrente" => ReceivableKind.Recurring,
            "onetime" or "one_time" or "one-time" or "unico" or "único" => ReceivableKind.OneTime,
            _ => throw new ArgumentException("Tipo inválido. Use installments, recurring ou oneTime."),
        };
    }

    private static string KindToApi(ReceivableKind kind) => kind switch
    {
        ReceivableKind.Installments => "installments",
        ReceivableKind.Recurring => "recurring",
        ReceivableKind.OneTime => "oneTime",
        _ => "installments",
    };

    private static int ClampDayOfMonth(int day) => Math.Clamp(day, 1, 31);

    private static DateOnly ParseDate(string raw, string label)
    {
        if (!DateOnly.TryParse(raw, out var date))
        {
            throw new ArgumentException($"Data de {label} inválida (use AAAA-MM-DD).");
        }

        return date;
    }

    private static DateOnly? ParseOptionalDate(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        return ParseDate(raw, "término");
    }
}
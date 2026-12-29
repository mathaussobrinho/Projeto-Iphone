using Assistente.Domain;

namespace Assistente.Application.Finance;

public static class ReceivableScheduleCalculator
{
    public static bool IsActive(AccountReceivable item, DateOnly today)
    {
        return item.Kind switch
        {
            ReceivableKind.OneTime => !item.IsSettled,
            ReceivableKind.Installments => item.TotalInstallments is > 0
                && item.PaidInstallments < item.TotalInstallments,
            ReceivableKind.Recurring => IsRecurringActive(item, today),
            _ => false,
        };
    }

    public static DateOnly? NextDueDate(AccountReceivable item)
    {
        return item.Kind switch
        {
            ReceivableKind.OneTime => item.IsSettled ? null : item.ExpectedDate,
            ReceivableKind.Installments => NextInstallmentDue(item),
            ReceivableKind.Recurring => NextRecurringDue(item, GoalMetricsBridge.Today()),
            _ => null,
        };
    }

    public static decimal AmountDueInMonth(AccountReceivable item, int year, int month, DateOnly today)
    {
        if (!CountsForMonth(item, year, month, today))
        {
            return 0;
        }

        return Math.Max(0, item.Amount);
    }

    public static decimal SumDueInMonth(IEnumerable<AccountReceivable> items, DateOnly today)
    {
        return items.Sum(item => AmountDueInMonth(item, today.Year, today.Month, today));
    }

    private static bool CountsForMonth(AccountReceivable item, int year, int month, DateOnly today)
    {
        return item.Kind switch
        {
            ReceivableKind.OneTime => !item.IsSettled
                && item.ExpectedDate is { } date
                && date.Year == year
                && date.Month == month,
            ReceivableKind.Installments => NextInstallmentDue(item) is { } due
                && due.Year == year
                && due.Month == month
                && item.PaidInstallments < (item.TotalInstallments ?? 0),
            ReceivableKind.Recurring => IsRecurringActive(item, today)
                && RecurringOccursInMonth(item, year, month),
            _ => false,
        };
    }

    private static DateOnly? NextInstallmentDue(AccountReceivable item)
    {
        if (item.TotalInstallments is null or <= 0
            || item.PaidInstallments >= item.TotalInstallments)
        {
            return null;
        }

        return DueOnMonthOffset(item.FirstDueDate, item.DayOfMonth, item.PaidInstallments);
    }

    private static DateOnly? NextRecurringDue(AccountReceivable item, DateOnly today)
    {
        if (!IsRecurringActive(item, today))
        {
            return null;
        }

        var candidate = new DateOnly(today.Year, today.Month, ClampDay(today.Year, today.Month, item.DayOfMonth));
        if (candidate >= today && candidate >= item.FirstDueDate
            && (item.EndDate is null || candidate <= item.EndDate))
        {
            return candidate;
        }

        var nextMonth = today.AddMonths(1);
        var next = new DateOnly(
            nextMonth.Year,
            nextMonth.Month,
            ClampDay(nextMonth.Year, nextMonth.Month, item.DayOfMonth));

        return item.EndDate is null || next <= item.EndDate ? next : null;
    }

    private static bool IsRecurringActive(AccountReceivable item, DateOnly today)
    {
        if (item.Kind != ReceivableKind.Recurring)
        {
            return false;
        }

        if (today < item.FirstDueDate)
        {
            return false;
        }

        return item.EndDate is null || today <= item.EndDate;
    }

    private static bool RecurringOccursInMonth(AccountReceivable item, int year, int month)
    {
        var monthStart = new DateOnly(year, month, 1);
        var monthEnd = monthStart.AddMonths(1).AddDays(-1);

        if (monthEnd < item.FirstDueDate)
        {
            return false;
        }

        if (item.EndDate is { } end && monthStart > end)
        {
            return false;
        }

        return true;
    }

    private static DateOnly DueOnMonthOffset(DateOnly firstDue, int dayOfMonth, int monthsAfterFirst)
    {
        var shifted = firstDue.AddMonths(monthsAfterFirst);
        var day = ClampDay(shifted.Year, shifted.Month, dayOfMonth);
        return new DateOnly(shifted.Year, shifted.Month, day);
    }

    private static int ClampDay(int year, int month, int dayOfMonth)
    {
        var daysInMonth = DateTime.DaysInMonth(year, month);
        return Math.Clamp(dayOfMonth, 1, daysInMonth);
    }
}

/// <summary>Evita referência circular Application → Infrastructure.</summary>
internal static class GoalMetricsBridge
{
    public static DateOnly Today() => Goals.GoalMetricsCalculator.TodayInSaoPaulo();
}
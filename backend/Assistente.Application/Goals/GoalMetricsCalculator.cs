using Assistente.Domain;

namespace Assistente.Application.Goals;

public sealed record GoalMetricsInput(
    decimal TargetValue,
    decimal CurrentValue,
    DateOnly StartDate,
    DateOnly EndDate);

public sealed record GoalMetricsResult(
    decimal RemainingValue,
    int PercentComplete,
    int DaysRemaining,
    decimal DailyNeeded,
    decimal WeeklyNeeded,
    DateOnly ProjectedCompletion,
    GoalStatus Status,
    string StatusLabel);

public static class GoalMetricsCalculator
{
    private static readonly string[] StatusLabels =
    {
        "Em andamento",
        "Atrasada",
        "Concluída",
    };

    public static GoalMetricsResult Calculate(GoalMetricsInput input, DateOnly today)
    {
        var targetValue = Math.Max(input.TargetValue, 0);
        var currentValue = Math.Max(input.CurrentValue, 0);
        var remainingValue = Math.Max(targetValue - currentValue, 0);
        var percentComplete = targetValue == 0
            ? 0
            : Math.Min(100, (int)Math.Round(currentValue / targetValue * 100, MidpointRounding.AwayFromZero));

        var daysRemaining = Math.Max(0, input.EndDate.DayNumber - today.DayNumber);
        var dailyNeeded = daysRemaining > 0 ? remainingValue / daysRemaining : remainingValue;

        var elapsed = Math.Max(1, today.DayNumber - input.StartDate.DayNumber);
        var pace = currentValue / elapsed;
        var projectedCompletion = input.EndDate;

        if (remainingValue == 0)
        {
            projectedCompletion = today;
        }
        else if (pace > 0)
        {
            var daysToFinish = (int)Math.Ceiling((double)(remainingValue / pace));
            projectedCompletion = today.AddDays(daysToFinish);
        }

        GoalStatus status;
        if (targetValue > 0 && currentValue >= targetValue)
        {
            status = GoalStatus.Completed;
        }
        else if (daysRemaining == 0)
        {
            status = GoalStatus.Late;
        }
        else
        {
            status = GoalStatus.InProgress;
        }

        return new GoalMetricsResult(
            remainingValue,
            percentComplete,
            daysRemaining,
            decimal.Round(dailyNeeded, 2, MidpointRounding.AwayFromZero),
            decimal.Round(dailyNeeded * 7, 2, MidpointRounding.AwayFromZero),
            projectedCompletion,
            status,
            StatusLabels[(int)status]);
    }

    public static DateOnly TodayInSaoPaulo()
    {
        var timeZone = TimeZoneInfo.FindSystemTimeZoneById("E. South America Standard Time");
        var now = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, timeZone);
        return DateOnly.FromDateTime(now);
    }
}
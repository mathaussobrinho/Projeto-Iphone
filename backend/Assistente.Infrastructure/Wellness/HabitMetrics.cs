using Assistente.Domain;

namespace Assistente.Infrastructure.Wellness;

internal static class HabitMetrics
{
    public static (int WeeklyDone, bool CompletedToday, int StreakDays, string FrequencyLabel) Calculate(
        Habit habit,
        IEnumerable<HabitRecord> records,
        DateOnly today)
    {
        var weekStart = WellnessTime.StartOfWeek(today);
        var weeklyDone = records.Count(record =>
            record.Completed && record.RecordedOn >= weekStart && record.RecordedOn <= today);

        var completedToday = records.Any(record => record.RecordedOn == today && record.Completed);
        var streak = CalculateStreak(records, today);
        var frequencyLabel = habit.WeeklyTarget >= 7
            ? "Todos os dias"
            : $"{habit.WeeklyTarget} vezes por semana";

        return (weeklyDone, completedToday, streak, frequencyLabel);
    }

    private static int CalculateStreak(IEnumerable<HabitRecord> records, DateOnly today)
    {
        var completedDays = records
            .Where(record => record.Completed)
            .Select(record => record.RecordedOn)
            .ToHashSet();

        var streak = 0;
        for (var cursor = today; completedDays.Contains(cursor); cursor = cursor.AddDays(-1))
        {
            streak++;
        }

        return streak;
    }
}
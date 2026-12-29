namespace Assistente.Infrastructure.Wellness;

internal static class WellnessTime
{
    private static readonly TimeZoneInfo SaoPaulo = ResolveSaoPaulo();

    public static DateOnly TodayInSaoPaulo()
    {
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, SaoPaulo).DateTime);
    }

    public static DateOnly StartOfWeek(DateOnly today)
    {
        var day = (int)today.DayOfWeek;
        var mondayOffset = day == 0 ? 6 : day - 1;
        return today.AddDays(-mondayOffset);
    }

    private static TimeZoneInfo ResolveSaoPaulo()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");
        }
        catch
        {
            return TimeZoneInfo.FindSystemTimeZoneById("E. South America Standard Time");
        }
    }
}
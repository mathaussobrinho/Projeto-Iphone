namespace Assistente.Infrastructure.Wellness;

internal static class WorkoutCatalog
{
    internal sealed record Slot(string Type, string Label, bool RequiresDistance, string? HabitName, int? WeeklyTarget);

    internal static readonly Slot[] All =
    [
        new("Academia", "Academia", false, "Academia", 7),
        new("Boxe", "Boxe", false, "Boxe", 3),
        new("Corrida", "Corrida", true, null, null),
        new("Trilha", "Trilha", true, null, null),
        new("Natação", "Natação", true, null, null),
        new("Ciclismo", "Ciclismo", true, null, null),
        new("Yoga", "Yoga", false, null, null),
        new("Crossfit", "Crossfit", false, null, null),
        new("Pilates", "Pilates", false, null, null),
        new("Futebol", "Futebol", false, null, null),
        new("Musculação", "Musculação", false, null, null),
    ];

    internal static readonly string[] DefaultMenuTypes =
    [
        "Academia",
        "Boxe",
        "Corrida",
        "Trilha",
    ];

    internal static Slot? Find(string workoutType) =>
        All.FirstOrDefault(item =>
            string.Equals(item.Type, workoutType, StringComparison.OrdinalIgnoreCase));
}
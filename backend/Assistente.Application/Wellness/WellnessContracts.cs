namespace Assistente.Application.Wellness;

public sealed record ActivityDto(
    string Id,
    string Name,
    string Type,
    int DurationMinutes,
    decimal? DistanceKm,
    int? Calories,
    string Date);

public sealed record HealthSummaryDto(
    int WorkoutsThisWeek,
    int WeeklyTarget,
    int DaysSinceLastWorkout,
    string? LastActivityDate,
    decimal? HeightCm,
    decimal? WeightKg,
    decimal? Bmi,
    decimal? BodyFatPercent,
    decimal? WaistCm,
    int WorkoutReminderAfterDays,
    int WorkoutsThisMonth,
    decimal TotalDistanceKmMonth,
    int TotalCaloriesMonth,
    string? TopActivityTypeMonth,
    decimal? WeightTrendDeltaKg);

public sealed record WeightHistoryEntryDto(string Date, decimal WeightKg);

public sealed record LogWeightRequest(decimal WeightKg);

public sealed record StravaActivityScanDto(string StravaId, string Date, string Name);

public sealed record StravaSyncResultDto(
    int Imported,
    int Updated,
    int Skipped,
    int FetchedFromStrava,
    string WindowStart,
    string ApiBuild,
    string? StravaError,
    IReadOnlyList<StravaActivityScanDto> Scanned);

public sealed record CreateActivityRequest(
    string Name,
    string Type,
    int DurationMinutes,
    decimal? DistanceKm,
    int? Calories,
    string Date,
    string? ExternalId,
    string? ExternalSource);

public sealed record PatchActivityRequest(
    int? DurationMinutes,
    int? Calories,
    decimal? DistanceKm);

public sealed record UpdateHealthProfileRequest(
    decimal? HeightCm,
    decimal? WeightKg,
    decimal? BodyFatPercent,
    decimal? WaistCm,
    int? WeeklyWorkoutTarget,
    int? WorkoutReminderAfterDays);

public sealed record HabitDto(
    string Id,
    string Name,
    string FrequencyLabel,
    int WeeklyTarget,
    int WeeklyDone,
    int StreakDays,
    bool CompletedToday);

public sealed record DailyWorkoutSlotDto(
    string WorkoutType,
    string Label,
    bool CompletedToday,
    decimal? DistanceKm,
    string? ActivityId,
    bool RequiresDistance,
    int? WeeklyDone,
    int? WeeklyTarget);

public sealed record LogWorkoutRequest(
    string WorkoutType,
    decimal? DistanceKm,
    int? DurationMinutes);

public sealed record WorkoutMenuOptionDto(
    string WorkoutType,
    string Label,
    bool RequiresDistance,
    bool Selected,
    int? SortOrder);

public sealed record UpdateWorkoutMenuRequest(IReadOnlyList<string> WorkoutTypes);

public sealed record RoutineTodayDto(
    IReadOnlyList<string> SuggestedTasks,
    IReadOnlyList<HabitDto> Habits,
    IReadOnlyList<DailyWorkoutSlotDto> DailyWorkouts,
    IReadOnlyList<ActivityDto> TodayActivities);

public interface IHealthService
{
    Task<IReadOnlyList<ActivityDto>> ListActivitiesAsync(CancellationToken cancellationToken);

    Task<HealthSummaryDto> GetSummaryAsync(CancellationToken cancellationToken);

    Task<HealthSummaryDto> UpdateProfileAsync(
        UpdateHealthProfileRequest request,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<WeightHistoryEntryDto>> ListWeightHistoryAsync(CancellationToken cancellationToken);

    Task<HealthSummaryDto> LogWeightAsync(LogWeightRequest request, CancellationToken cancellationToken);

    Task<StravaSyncResultDto> SyncStravaActivitiesAsync(CancellationToken cancellationToken);

    Task<ActivityDto?> PatchActivityAsync(
        Guid id,
        PatchActivityRequest request,
        CancellationToken cancellationToken);

    Task<ActivityDto> CreateActivityAsync(
        CreateActivityRequest request,
        CancellationToken cancellationToken);

    Task<bool> DeleteActivityAsync(Guid id, CancellationToken cancellationToken);
}

public interface IRoutineService
{
    Task<RoutineTodayDto> GetTodayAsync(CancellationToken cancellationToken);

    Task<IReadOnlyList<HabitDto>> ListHabitsAsync(CancellationToken cancellationToken);

    Task<HabitDto?> ToggleTodayAsync(Guid habitId, CancellationToken cancellationToken);

    Task<IReadOnlyList<DailyWorkoutSlotDto>> ListDailyWorkoutsAsync(CancellationToken cancellationToken);

    Task<DailyWorkoutSlotDto?> LogWorkoutAsync(LogWorkoutRequest request, CancellationToken cancellationToken);

    Task<DailyWorkoutSlotDto?> ClearWorkoutTodayAsync(string workoutType, CancellationToken cancellationToken);

    Task<IReadOnlyList<WorkoutMenuOptionDto>> ListWorkoutMenuOptionsAsync(CancellationToken cancellationToken);

    Task<IReadOnlyList<WorkoutMenuOptionDto>> UpdateWorkoutMenuAsync(
        UpdateWorkoutMenuRequest request,
        CancellationToken cancellationToken);
}
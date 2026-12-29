using Assistente.Application.Wellness;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Wellness;

public sealed class RoutineService : IRoutineService
{
    private readonly AppDbContext _db;

    public RoutineService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<RoutineTodayDto> GetTodayAsync(CancellationToken cancellationToken)
    {
        await EnsureWorkoutMenuAsync(cancellationToken);
        await EnsureWorkoutHabitsAsync(cancellationToken);
        var habits = await ListHabitsAsync(cancellationToken);
        var dailyWorkouts = await BuildDailyWorkoutsAsync(cancellationToken);
        var todayActivities = await ListTodayActivitiesAsync(cancellationToken);

        var tasks = new List<string>();
        var pending = dailyWorkouts.Where(slot => !slot.CompletedToday).Select(slot => slot.Label).ToList();
        if (pending.Count > 0)
        {
            tasks.Add($"Registrar hoje: {string.Join(", ", pending)}");
        }
        else
        {
            tasks.Add("Treinos de hoje registrados.");
        }

        foreach (var habit in habits.Where(item => !item.CompletedToday && IsWorkoutHabit(item.Name)))
        {
            tasks.Add($"Hábito pendente: {habit.Name}");
        }

        return new RoutineTodayDto(tasks, habits, dailyWorkouts, todayActivities);
    }

    public Task<IReadOnlyList<DailyWorkoutSlotDto>> ListDailyWorkoutsAsync(CancellationToken cancellationToken) =>
        BuildDailyWorkoutsAsync(cancellationToken);

    public async Task<IReadOnlyList<WorkoutMenuOptionDto>> ListWorkoutMenuOptionsAsync(
        CancellationToken cancellationToken)
    {
        await EnsureWorkoutMenuAsync(cancellationToken);
        return await BuildWorkoutMenuOptionsAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<WorkoutMenuOptionDto>> UpdateWorkoutMenuAsync(
        UpdateWorkoutMenuRequest request,
        CancellationToken cancellationToken)
    {
        await EnsureWorkoutMenuAsync(cancellationToken);
        var userId = LocalIdentity.UserId;
        var normalized = new List<string>();
        foreach (var raw in request.WorkoutTypes)
        {
            if (string.IsNullOrWhiteSpace(raw))
            {
                continue;
            }

            var slot = WorkoutCatalog.Find(raw.Trim());
            if (slot is null)
            {
                continue;
            }

            if (normalized.Any(type => string.Equals(type, slot.Type, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            normalized.Add(slot.Type);
        }

        if (normalized.Count == 0)
        {
            normalized = WorkoutCatalog.DefaultMenuTypes.ToList();
        }

        var existing = await _db.RoutineWorkoutMenuItems
            .Where(item => item.UserId == userId)
            .ToListAsync(cancellationToken);

        _db.RoutineWorkoutMenuItems.RemoveRange(existing);
        for (var index = 0; index < normalized.Count; index++)
        {
            _db.RoutineWorkoutMenuItems.Add(new RoutineWorkoutMenuItem
            {
                UserId = userId,
                WorkoutType = normalized[index],
                SortOrder = index,
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await BuildWorkoutMenuOptionsAsync(cancellationToken);
    }

    public async Task<DailyWorkoutSlotDto?> LogWorkoutAsync(
        LogWorkoutRequest request,
        CancellationToken cancellationToken)
    {
        await EnsureWorkoutMenuAsync(cancellationToken);
        await EnsureWorkoutHabitsAsync(cancellationToken);
        var slot = WorkoutCatalog.Find(request.WorkoutType);
        if (slot is null)
        {
            return null;
        }

        if (slot.RequiresDistance && (!request.DistanceKm.HasValue || request.DistanceKm <= 0))
        {
            return null;
        }

        var today = WellnessTime.TodayInSaoPaulo();
        var already = await FindTodayActivityAsync(slot.Type, today, cancellationToken);
        if (already is not null)
        {
            var workouts = await BuildDailyWorkoutsAsync(cancellationToken);
            return workouts.FirstOrDefault(item =>
                string.Equals(item.WorkoutType, slot.Type, StringComparison.OrdinalIgnoreCase));
        }

        _db.Activities.Add(new Activity
        {
            UserId = LocalIdentity.UserId,
            Name = slot.Label,
            Type = slot.Type,
            DurationMinutes = request.DurationMinutes ?? 0,
            DistanceKm = request.DistanceKm,
            OccurredOn = today,
        });

        if (!string.IsNullOrWhiteSpace(slot.HabitName))
        {
            await MarkHabitTodayAsync(slot.HabitName, today, true, cancellationToken);
        }

        await _db.SaveChangesAsync(cancellationToken);
        var built = await BuildDailyWorkoutsAsync(cancellationToken);
        return built.FirstOrDefault(item =>
            string.Equals(item.WorkoutType, slot.Type, StringComparison.OrdinalIgnoreCase));
    }

    public async Task<DailyWorkoutSlotDto?> ClearWorkoutTodayAsync(
        string workoutType,
        CancellationToken cancellationToken)
    {
        var slot = WorkoutCatalog.Find(workoutType);
        if (slot is null)
        {
            return null;
        }

        var today = WellnessTime.TodayInSaoPaulo();
        var activity = await FindTodayActivityAsync(slot.Type, today, cancellationToken);
        if (activity is not null)
        {
            _db.Activities.Remove(activity);
        }

        if (!string.IsNullOrWhiteSpace(slot.HabitName))
        {
            await MarkHabitTodayAsync(slot.HabitName, today, false, cancellationToken);
        }

        await _db.SaveChangesAsync(cancellationToken);
        var built = await BuildDailyWorkoutsAsync(cancellationToken);
        return built.FirstOrDefault(item =>
            string.Equals(item.WorkoutType, slot.Type, StringComparison.OrdinalIgnoreCase));
    }

    public async Task<IReadOnlyList<HabitDto>> ListHabitsAsync(CancellationToken cancellationToken)
    {
        await EnsureWorkoutHabitsAsync(cancellationToken);
        var today = WellnessTime.TodayInSaoPaulo();
        var habits = await _db.Habits
            .AsNoTracking()
            .Include(habit => habit.Records)
            .Where(habit => habit.UserId == LocalIdentity.UserId)
            .OrderBy(habit => habit.Name)
            .ToListAsync(cancellationToken);

        return habits
            .Select(habit =>
            {
                var metrics = HabitMetrics.Calculate(habit, habit.Records, today);
                return new HabitDto(
                    habit.Id.ToString(),
                    habit.Name,
                    metrics.FrequencyLabel,
                    habit.WeeklyTarget,
                    metrics.WeeklyDone,
                    metrics.StreakDays,
                    metrics.CompletedToday);
            })
            .ToList();
    }

    public async Task<HabitDto?> ToggleTodayAsync(Guid habitId, CancellationToken cancellationToken)
    {
        var habit = await _db.Habits
            .Include(item => item.Records)
            .FirstOrDefaultAsync(item => item.Id == habitId && item.UserId == LocalIdentity.UserId, cancellationToken);

        if (habit is null)
        {
            return null;
        }

        var today = WellnessTime.TodayInSaoPaulo();
        var existing = habit.Records.FirstOrDefault(record => record.RecordedOn == today);
        if (existing is null)
        {
            existing = new HabitRecord
            {
                HabitId = habit.Id,
                RecordedOn = today,
                Completed = true,
            };
            _db.HabitRecords.Add(existing);
        }
        else
        {
            existing.Completed = !existing.Completed;
        }

        await _db.SaveChangesAsync(cancellationToken);
        await _db.Entry(habit).Collection(item => item.Records).LoadAsync(cancellationToken);
        var metrics = HabitMetrics.Calculate(habit, habit.Records, today);
        return new HabitDto(
            habit.Id.ToString(),
            habit.Name,
            metrics.FrequencyLabel,
            habit.WeeklyTarget,
            metrics.WeeklyDone,
            metrics.StreakDays,
            metrics.CompletedToday);
    }

    private async Task<IReadOnlyList<DailyWorkoutSlotDto>> BuildDailyWorkoutsAsync(CancellationToken cancellationToken)
    {
        var today = WellnessTime.TodayInSaoPaulo();
        var weekStart = WellnessTime.StartOfWeek(today);
        var activities = await _db.Activities
            .AsNoTracking()
            .Where(activity => activity.UserId == LocalIdentity.UserId)
            .Where(activity => activity.OccurredOn == today
                || activity.OccurredOn >= weekStart)
            .ToListAsync(cancellationToken);

        var habits = await _db.Habits
            .AsNoTracking()
            .Include(habit => habit.Records)
            .Where(habit => habit.UserId == LocalIdentity.UserId)
            .ToListAsync(cancellationToken);

        var menuTypes = await ListSelectedMenuTypesAsync(cancellationToken);
        var slots = new List<DailyWorkoutSlotDto>();
        foreach (var menuType in menuTypes)
        {
            var catalog = WorkoutCatalog.Find(menuType);
            if (catalog is null)
            {
                continue;
            }
            var todayActivity = activities.FirstOrDefault(activity =>
                activity.OccurredOn == today
                && string.Equals(activity.Type, catalog.Type, StringComparison.OrdinalIgnoreCase));

            int? weeklyDone = null;
            int? weeklyTarget = catalog.WeeklyTarget;
            if (!string.IsNullOrWhiteSpace(catalog.HabitName))
            {
                var habit = habits.FirstOrDefault(item =>
                    string.Equals(item.Name, catalog.HabitName, StringComparison.OrdinalIgnoreCase));
                if (habit is not null)
                {
                    weeklyTarget = habit.WeeklyTarget;
                    weeklyDone = habit.Records.Count(record =>
                        record.Completed
                        && record.RecordedOn >= weekStart
                        && record.RecordedOn <= today);
                }
            }
            else
            {
                weeklyDone = activities.Count(activity =>
                    activity.OccurredOn >= weekStart
                    && activity.OccurredOn <= today
                    && string.Equals(activity.Type, catalog.Type, StringComparison.OrdinalIgnoreCase));
                weeklyTarget = null;
            }

            slots.Add(new DailyWorkoutSlotDto(
                catalog.Type,
                catalog.Label,
                todayActivity is not null,
                todayActivity?.DistanceKm,
                todayActivity?.Id.ToString(),
                catalog.RequiresDistance,
                weeklyDone,
                weeklyTarget));
        }

        return slots;
    }

    private async Task EnsureWorkoutMenuAsync(CancellationToken cancellationToken)
    {
        var userId = LocalIdentity.UserId;
        if (await _db.RoutineWorkoutMenuItems.AnyAsync(item => item.UserId == userId, cancellationToken))
        {
            return;
        }

        for (var index = 0; index < WorkoutCatalog.DefaultMenuTypes.Length; index++)
        {
            _db.RoutineWorkoutMenuItems.Add(new RoutineWorkoutMenuItem
            {
                UserId = userId,
                WorkoutType = WorkoutCatalog.DefaultMenuTypes[index],
                SortOrder = index,
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<IReadOnlyList<string>> ListSelectedMenuTypesAsync(CancellationToken cancellationToken)
    {
        await EnsureWorkoutMenuAsync(cancellationToken);
        return await _db.RoutineWorkoutMenuItems
            .AsNoTracking()
            .Where(item => item.UserId == LocalIdentity.UserId)
            .OrderBy(item => item.SortOrder)
            .Select(item => item.WorkoutType)
            .ToListAsync(cancellationToken);
    }

    private async Task<IReadOnlyList<WorkoutMenuOptionDto>> BuildWorkoutMenuOptionsAsync(
        CancellationToken cancellationToken)
    {
        var selected = await _db.RoutineWorkoutMenuItems
            .AsNoTracking()
            .Where(item => item.UserId == LocalIdentity.UserId)
            .ToListAsync(cancellationToken);

        var selectedMap = selected.ToDictionary(
            item => item.WorkoutType,
            item => item.SortOrder,
            StringComparer.OrdinalIgnoreCase);

        return WorkoutCatalog.All
            .Select(slot =>
            {
                var isSelected = selectedMap.ContainsKey(slot.Type);
                selectedMap.TryGetValue(slot.Type, out var sortOrder);
                return new WorkoutMenuOptionDto(
                    slot.Type,
                    slot.Label,
                    slot.RequiresDistance,
                    isSelected,
                    isSelected ? sortOrder : null);
            })
            .OrderBy(option => option.Selected ? option.SortOrder ?? 0 : 999)
            .ThenBy(option => option.Label, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private async Task<IReadOnlyList<ActivityDto>> ListTodayActivitiesAsync(CancellationToken cancellationToken)
    {
        var today = WellnessTime.TodayInSaoPaulo();
        var items = await _db.Activities
            .AsNoTracking()
            .Where(activity => activity.UserId == LocalIdentity.UserId && activity.OccurredOn == today)
            .OrderBy(activity => activity.Type)
            .ToListAsync(cancellationToken);

        return items
            .Select(activity => new ActivityDto(
                activity.Id.ToString(),
                activity.Name,
                activity.Type,
                activity.DurationMinutes,
                activity.DistanceKm,
                activity.Calories,
                activity.OccurredOn.ToString("yyyy-MM-dd")))
            .ToList();
    }

    private async Task<Activity?> FindTodayActivityAsync(
        string workoutType,
        DateOnly today,
        CancellationToken cancellationToken)
    {
        return await _db.Activities.FirstOrDefaultAsync(
            activity =>
                activity.UserId == LocalIdentity.UserId
                && activity.OccurredOn == today
                && activity.Type == workoutType,
            cancellationToken);
    }

    private async Task MarkHabitTodayAsync(
        string habitName,
        DateOnly today,
        bool completed,
        CancellationToken cancellationToken)
    {
        var habit = await _db.Habits
            .Include(item => item.Records)
            .FirstOrDefaultAsync(
                item => item.UserId == LocalIdentity.UserId && item.Name == habitName,
                cancellationToken);

        if (habit is null)
        {
            return;
        }

        var record = habit.Records.FirstOrDefault(item => item.RecordedOn == today);
        if (completed)
        {
            if (record is null)
            {
                _db.HabitRecords.Add(new HabitRecord
                {
                    HabitId = habit.Id,
                    RecordedOn = today,
                    Completed = true,
                });
            }
            else
            {
                record.Completed = true;
            }
        }
        else if (record is not null)
        {
            record.Completed = false;
        }
    }

    private async Task EnsureWorkoutHabitsAsync(CancellationToken cancellationToken)
    {
        var existingNames = await _db.Habits
            .Where(habit => habit.UserId == LocalIdentity.UserId)
            .Select(habit => habit.Name)
            .ToListAsync(cancellationToken);

        foreach (var slot in WorkoutCatalog.All.Where(item => item.HabitName is not null))
        {
            if (existingNames.Any(name => string.Equals(name, slot.HabitName, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            _db.Habits.Add(new Habit
            {
                UserId = LocalIdentity.UserId,
                Name = slot.HabitName!,
                WeeklyTarget = slot.WeeklyTarget ?? 1,
            });
        }

        if (_db.ChangeTracker.HasChanges())
        {
            await _db.SaveChangesAsync(cancellationToken);
        }
    }

    private static bool IsWorkoutHabit(string name) =>
        string.Equals(name, "Academia", StringComparison.OrdinalIgnoreCase)
        || string.Equals(name, "Boxe", StringComparison.OrdinalIgnoreCase);
}
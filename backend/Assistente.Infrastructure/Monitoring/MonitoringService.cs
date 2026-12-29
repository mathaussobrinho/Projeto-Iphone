using Assistente.Application.Goals;
using Assistente.Application.Monitoring;
using Assistente.Application.Wellness;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Monitoring;

public sealed class MonitoringService : IMonitoringService
{
    private readonly AppDbContext _db;
    private readonly IGoalsService _goals;
    private readonly IHealthService _health;
    private readonly IRoutineService _routine;

    public MonitoringService(
        AppDbContext db,
        IGoalsService goals,
        IHealthService health,
        IRoutineService routine)
    {
        _db = db;
        _goals = goals;
        _health = health;
        _routine = routine;
    }

    public async Task<MonitoringSummaryDto> GetSummaryAsync(CancellationToken cancellationToken)
    {
        var computed = await BuildComputedAlertsAsync(cancellationToken);
        var stored = await _db.Notifications
            .AsNoTracking()
            .Where(notification => notification.UserId == LocalIdentity.UserId)
            .OrderByDescending(notification => notification.CreatedAt)
            .Take(20)
            .ToListAsync(cancellationToken);

        var merged = computed
            .Concat(stored.Select(MapStored))
            .Take(12)
            .ToList();

        var unread = await _db.Notifications
            .CountAsync(
                notification => notification.UserId == LocalIdentity.UserId && notification.ReadAt == null,
                cancellationToken);

        return new MonitoringSummaryDto(merged, BuildDigest(merged), unread);
    }

    public async Task<MonitoringSummaryDto> RefreshAsync(CancellationToken cancellationToken)
    {
        var alerts = await BuildComputedAlertsAsync(cancellationToken);
        foreach (var alert in alerts)
        {
            var exists = await _db.Notifications.AnyAsync(
                notification =>
                    notification.UserId == LocalIdentity.UserId
                    && notification.Title == alert.Title
                    && notification.CreatedAt.UtcDateTime.Date == DateTimeOffset.UtcNow.UtcDateTime.Date,
                cancellationToken);

            if (exists)
            {
                continue;
            }

            _db.Notifications.Add(new Notification
            {
                UserId = LocalIdentity.UserId,
                Title = alert.Title,
                Body = alert.Body,
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await GetSummaryAsync(cancellationToken);
    }

    public async Task MarkReadAsync(Guid notificationId, CancellationToken cancellationToken)
    {
        var notification = await _db.Notifications.FirstOrDefaultAsync(
            item => item.Id == notificationId && item.UserId == LocalIdentity.UserId,
            cancellationToken);

        if (notification is null)
        {
            return;
        }

        notification.ReadAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<List<MonitoringAlertDto>> BuildComputedAlertsAsync(CancellationToken cancellationToken)
    {
        var alerts = new List<MonitoringAlertDto>();
        var goals = await _goals.ListAsync(cancellationToken);
        foreach (var goal in goals.Where(item => item.Status == "Atrasada"))
        {
            alerts.Add(new MonitoringAlertDto(
                $"goal-{goal.Id}",
                "warning",
                $"Meta atrasada: {goal.Name}",
                $"Faltam {goal.RemainingValue} ({goal.Unit}). Projeção: {goal.ProjectedCompletion}.",
                "goals",
                DateTimeOffset.UtcNow.ToString("O")));
        }

        var health = await _health.GetSummaryAsync(cancellationToken);
        if (health.WorkoutsThisWeek < health.WeeklyTarget)
        {
            alerts.Add(new MonitoringAlertDto(
                "health-week",
                "info",
                "Frequência de treinos",
                $"Você registrou {health.WorkoutsThisWeek}/{health.WeeklyTarget} treinos nesta semana.",
                "health",
                DateTimeOffset.UtcNow.ToString("O")));
        }

        if (health.DaysSinceLastWorkout >= 3)
        {
            alerts.Add(new MonitoringAlertDto(
                "health-idle",
                "warning",
                "Tempo sem treinar",
                health.LastActivityDate is null
                    ? "Nenhuma atividade registrada ainda."
                    : $"Último treino em {health.LastActivityDate} ({health.DaysSinceLastWorkout} dia(s)).",
                "health",
                DateTimeOffset.UtcNow.ToString("O")));
        }

        var habits = await _routine.ListHabitsAsync(cancellationToken);
        foreach (var habit in habits.Where(item => item.WeeklyDone < item.WeeklyTarget && !item.CompletedToday))
        {
            alerts.Add(new MonitoringAlertDto(
                $"habit-{habit.Id}",
                "info",
                $"Hábito pendente: {habit.Name}",
                $"{habit.WeeklyDone}/{habit.WeeklyTarget} nesta semana.",
                "routine",
                DateTimeOffset.UtcNow.ToString("O")));
        }

        return alerts;
    }

    private static MonitoringAlertDto MapStored(Notification notification)
    {
        return new MonitoringAlertDto(
            notification.Id.ToString(),
            "stored",
            notification.Title,
            notification.Body,
            "notifications",
            notification.CreatedAt.ToString("O"));
    }

    private static string BuildDigest(IReadOnlyList<MonitoringAlertDto> alerts)
    {
        if (alerts.Count == 0)
        {
            return "Nenhum alerta relevante agora. Metas, rotina e saúde estão dentro do esperado.";
        }

        return string.Join(" ", alerts.Take(3).Select(alert => $"{alert.Title}: {alert.Body}"));
    }
}
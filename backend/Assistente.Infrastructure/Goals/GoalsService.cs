using Assistente.Application.Goals;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Goals;

public sealed class GoalsService : IGoalsService
{
    private readonly AppDbContext _db;

    public GoalsService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<GoalDto>> ListAsync(CancellationToken cancellationToken)
    {
        var goals = await Query()
            .OrderByDescending(goal => goal.UpdatedAt)
            .ToListAsync(cancellationToken);

        return goals.Select(Map).ToList();
    }

    public async Task<GoalDto?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var goal = await Query()
            .FirstOrDefaultAsync(entity => entity.Id == id, cancellationToken);

        return goal is null ? null : Map(goal);
    }

    public async Task<GoalDto> CreateAsync(GoalUpsertRequest request, CancellationToken cancellationToken)
    {
        Validate(request);
        var category = await ResolveCategoryAsync(request.Category, cancellationToken);
        var dates = ParseDates(request.StartDate, request.EndDate);

        var entity = new Goal
        {
            UserId = LocalIdentity.UserId,
            CategoryId = category?.Id,
            Name = request.Name.Trim(),
            Description = request.Description.Trim(),
            Unit = string.IsNullOrWhiteSpace(request.Unit) ? "unidades" : request.Unit.Trim(),
            TargetValue = request.TargetValue,
            CurrentValue = request.CurrentValue,
            StartDate = dates.start,
            EndDate = dates.end,
            CoverPath = NormalizeCover(request.CoverUri),
        };

        ApplyMetrics(entity);
        _db.Goals.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        await _db.Entry(entity).Reference(goal => goal.Category).LoadAsync(cancellationToken);

        return Map(entity);
    }

    public async Task<GoalDto?> UpdateAsync(Guid id, GoalUpsertRequest request, CancellationToken cancellationToken)
    {
        Validate(request);
        var entity = await _db.Goals
            .Include(goal => goal.Category)
            .FirstOrDefaultAsync(goal => goal.Id == id && goal.UserId == LocalIdentity.UserId, cancellationToken);
        if (entity is null)
        {
            return null;
        }

        var category = await ResolveCategoryAsync(request.Category, cancellationToken);
        var dates = ParseDates(request.StartDate, request.EndDate);

        entity.CategoryId = category?.Id;
        entity.Name = request.Name.Trim();
        entity.Description = request.Description.Trim();
        entity.Unit = string.IsNullOrWhiteSpace(request.Unit) ? "unidades" : request.Unit.Trim();
        entity.TargetValue = request.TargetValue;
        entity.CurrentValue = request.CurrentValue;
        entity.StartDate = dates.start;
        entity.EndDate = dates.end;
        entity.CoverPath = NormalizeCover(request.CoverUri);

        ApplyMetrics(entity);
        await _db.SaveChangesAsync(cancellationToken);
        await _db.Entry(entity).Reference(goal => goal.Category).LoadAsync(cancellationToken);

        return Map(entity);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await _db.Goals
            .FirstOrDefaultAsync(goal => goal.Id == id && goal.UserId == LocalIdentity.UserId, cancellationToken);

        if (entity is null)
        {
            return false;
        }

        _db.Goals.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private IQueryable<Goal> Query()
    {
        return _db.Goals
            .AsNoTracking()
            .Include(goal => goal.Category)
            .Where(goal => goal.UserId == LocalIdentity.UserId);
    }

    private async Task<GoalCategory?> ResolveCategoryAsync(string categoryName, CancellationToken cancellationToken)
    {
        var name = categoryName.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return null;
        }

        var existing = await _db.GoalCategories
            .FirstOrDefaultAsync(category => category.Name == name, cancellationToken);

        if (existing is not null)
        {
            return existing;
        }

        existing = new GoalCategory { Name = name };
        _db.GoalCategories.Add(existing);
        await _db.SaveChangesAsync(cancellationToken);
        return existing;
    }

    private static void Validate(GoalUpsertRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            throw new ArgumentException("Informe o nome da meta.");
        }

        if (request.TargetValue < 0 || request.CurrentValue < 0)
        {
            throw new ArgumentException("Valores não podem ser negativos.");
        }
    }

    private static (DateOnly start, DateOnly end) ParseDates(string startDate, string endDate)
    {
        if (!DateOnly.TryParse(startDate, out var start))
        {
            throw new ArgumentException("Data de início inválida.");
        }

        if (!DateOnly.TryParse(endDate, out var end))
        {
            throw new ArgumentException("Data de término inválida.");
        }

        if (end < start)
        {
            throw new ArgumentException("A data final não pode ser anterior à inicial.");
        }

        return (start, end);
    }

    private static string? NormalizeCover(string? coverUri)
    {
        var value = coverUri?.Trim();
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }

    private static void ApplyMetrics(Goal entity)
    {
        var metrics = GoalMetricsCalculator.Calculate(
            new GoalMetricsInput(entity.TargetValue, entity.CurrentValue, entity.StartDate, entity.EndDate),
            GoalMetricsCalculator.TodayInSaoPaulo());
        entity.Status = metrics.Status;
    }

    private static GoalDto Map(Goal entity)
    {
        var metrics = GoalMetricsCalculator.Calculate(
            new GoalMetricsInput(entity.TargetValue, entity.CurrentValue, entity.StartDate, entity.EndDate),
            GoalMetricsCalculator.TodayInSaoPaulo());

        return new GoalDto(
            entity.Id.ToString(),
            entity.Name,
            entity.Description,
            entity.Category?.Name ?? "Personalizada",
            entity.Unit,
            0,
            entity.TargetValue,
            entity.CurrentValue,
            entity.StartDate.ToString("yyyy-MM-dd"),
            entity.EndDate.ToString("yyyy-MM-dd"),
            metrics.StatusLabel,
            entity.CoverPath,
            metrics.RemainingValue,
            metrics.PercentComplete,
            metrics.DaysRemaining,
            metrics.DailyNeeded,
            metrics.WeeklyNeeded,
            metrics.ProjectedCompletion.ToString("yyyy-MM-dd"));
    }
}
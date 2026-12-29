using Assistente.Application.Wellness;
using Assistente.Domain;
using Assistente.Infrastructure.Integrations;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Wellness;

public sealed class HealthService : IHealthService
{
    private const string StravaSource = "strava";
    private readonly AppDbContext _db;
    private readonly StravaOAuthClient _strava;

    public HealthService(AppDbContext db, StravaOAuthClient strava)
    {
        _db = db;
        _strava = strava;
    }

    public async Task<IReadOnlyList<ActivityDto>> ListActivitiesAsync(CancellationToken cancellationToken)
    {
        var items = await _db.Activities
            .AsNoTracking()
            .Where(activity => activity.UserId == LocalIdentity.UserId)
            .OrderByDescending(activity => activity.OccurredOn)
            .ThenByDescending(activity => activity.CreatedAt)
            .Take(50)
            .ToListAsync(cancellationToken);

        return items.Select(MapActivity).ToList();
    }

    public async Task<HealthSummaryDto> GetSummaryAsync(CancellationToken cancellationToken)
    {
        var settings = await GetOrCreateSettingsAsync(cancellationToken);
        return await BuildSummaryAsync(settings, cancellationToken);
    }

    public async Task<HealthSummaryDto> UpdateProfileAsync(
        UpdateHealthProfileRequest request,
        CancellationToken cancellationToken)
    {
        var settings = await GetOrCreateSettingsAsync(cancellationToken);

        if (request.HeightCm.HasValue)
        {
            settings.HeightCm = decimal.Round(
                Math.Clamp(request.HeightCm.Value, 50, 250),
                1,
                MidpointRounding.AwayFromZero);
        }

        if (request.WeightKg.HasValue)
        {
            var weight = decimal.Round(
                Math.Clamp(request.WeightKg.Value, 20, 400),
                1,
                MidpointRounding.AwayFromZero);
            settings.WeightKg = weight;
            await UpsertWeightMeasurementAsync(weight, WellnessTime.TodayInSaoPaulo(), cancellationToken);
        }

        if (request.BodyFatPercent.HasValue)
        {
            settings.BodyFatPercent = decimal.Round(
                Math.Clamp(request.BodyFatPercent.Value, 1, 70),
                1,
                MidpointRounding.AwayFromZero);
        }

        if (request.WaistCm.HasValue)
        {
            settings.WaistCm = decimal.Round(
                Math.Clamp(request.WaistCm.Value, 40, 200),
                1,
                MidpointRounding.AwayFromZero);
        }

        if (request.WeeklyWorkoutTarget.HasValue)
        {
            settings.WeeklyWorkoutTarget = Math.Clamp(request.WeeklyWorkoutTarget.Value, 1, 14);
        }

        if (request.WorkoutReminderAfterDays.HasValue)
        {
            settings.WorkoutReminderAfterDays = Math.Clamp(request.WorkoutReminderAfterDays.Value, 0, 30);
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await BuildSummaryAsync(settings, cancellationToken);
    }

    public async Task<IReadOnlyList<WeightHistoryEntryDto>> ListWeightHistoryAsync(
        CancellationToken cancellationToken)
    {
        var items = await _db.WeightMeasurements
            .AsNoTracking()
            .Where(item => item.UserId == LocalIdentity.UserId)
            .OrderByDescending(item => item.RecordedOn)
            .Take(90)
            .ToListAsync(cancellationToken);

        return items
            .OrderBy(item => item.RecordedOn)
            .Select(item => new WeightHistoryEntryDto(
                item.RecordedOn.ToString("yyyy-MM-dd"),
                decimal.Round(item.WeightKg, 1, MidpointRounding.AwayFromZero)))
            .ToList();
    }

    public async Task<HealthSummaryDto> LogWeightAsync(
        LogWeightRequest request,
        CancellationToken cancellationToken)
    {
        var settings = await GetOrCreateSettingsAsync(cancellationToken);
        var today = WellnessTime.TodayInSaoPaulo();
        var weight = decimal.Round(Math.Clamp(request.WeightKg, 20, 400), 1, MidpointRounding.AwayFromZero);
        settings.WeightKg = weight;
        await UpsertWeightMeasurementAsync(weight, today, cancellationToken);
        await _db.SaveChangesAsync(cancellationToken);
        return await BuildSummaryAsync(settings, cancellationToken);
    }

    public async Task<StravaSyncResultDto> SyncStravaActivitiesAsync(CancellationToken cancellationToken)
    {
        var windowStart = DateTimeOffset.UtcNow.AddDays(-14);
        var afterUnix = windowStart.ToUnixTimeSeconds();
        var windowIso = windowStart.ToString("o");

        var integration = await _db.Integrations
            .Include(item => item.Token)
            .FirstOrDefaultAsync(
                item => item.UserId == LocalIdentity.UserId
                    && item.Provider == IntegrationProvider.Strava
                    && item.Enabled,
                cancellationToken);

        if (integration?.Token is null)
        {
            return EmptyStravaSync(windowIso, "strava_not_connected");
        }

        if (!IntegrationTokenPayload.TryDeserializeStrava(
                integration.Token.ProtectedValue,
                out var accessToken,
                out var refreshToken))
        {
            return EmptyStravaSync(windowIso, "token_invalid");
        }

        await NormalizeLegacyGymTypesAsync(cancellationToken);

        var fetch = await _strava.ListActivitiesAfterAsync(accessToken, afterUnix, cancellationToken);
        // #region agent log
        AgentDebugLog(
            "B",
            $"{nameof(HealthService)}.{nameof(SyncStravaActivitiesAsync)}:fetch",
            "strava_list_after",
            new { afterUnix, windowIso, count = fetch.Activities.Count, fetch.LastHttpStatus, fetch.Error });
        // #endregion
        if (fetch.Activities.Count == 0
            && (fetch.LastHttpStatus == 401 || fetch.LastHttpStatus == 403)
            && !string.IsNullOrWhiteSpace(refreshToken))
        {
            var refreshed = await _strava.RefreshAccessTokenAsync(refreshToken!, cancellationToken);
            if (refreshed is not null)
            {
                integration.Token.ProtectedValue = IntegrationTokenPayload.SerializeStrava(
                    refreshed.AccessToken,
                    refreshed.RefreshToken);
                await _db.SaveChangesAsync(cancellationToken);
                accessToken = refreshed.AccessToken;
                fetch = await _strava.ListActivitiesAfterAsync(accessToken, afterUnix, cancellationToken);
            }
            else
            {
                return EmptyStravaSync(windowIso, "token_refresh_failed");
            }
        }

        var remote = fetch.Activities;
        var scanned = remote
            .Select(item => new StravaActivityScanDto(
                item.Id.ToString(),
                DateOnly.FromDateTime(item.StartDateLocal).ToString("yyyy-MM-dd"),
                item.Name))
            .ToList();

        var ignoredStravaIds = await _db.StravaIgnoredActivities
            .AsNoTracking()
            .Where(entry => entry.UserId == LocalIdentity.UserId)
            .Select(entry => entry.ExternalId)
            .ToHashSetAsync(cancellationToken);

        var imported = 0;
        var updated = 0;
        var skipped = 0;

        foreach (var item in remote)
        {
            var externalId = item.Id.ToString();
            if (ignoredStravaIds.Contains(externalId))
            {
                skipped++;
                continue;
            }

            var mapped = await MapStravaActivityAsync(item, accessToken, cancellationToken);

            var existing = await _db.Activities.FirstOrDefaultAsync(
                activity => activity.UserId == LocalIdentity.UserId
                    && activity.ExternalSource == StravaSource
                    && activity.ExternalId == externalId,
                cancellationToken);

            if (existing is null)
            {
                existing = await LinkOrphanStravaActivityAsync(mapped, cancellationToken);
            }

            if (existing is null)
            {
                _db.Activities.Add(mapped);
                imported++;
                continue;
            }

            if (string.IsNullOrWhiteSpace(existing.ExternalId))
            {
                existing.ExternalSource = StravaSource;
                existing.ExternalId = externalId;
            }

            if (MergeStravaActivity(existing, mapped))
            {
                updated++;
            }
            else
            {
                skipped++;
            }
        }

        if (imported > 0 || updated > 0)
        {
            await _db.SaveChangesAsync(cancellationToken);
        }

        string? stravaError = fetch.Error;
        if (stravaError is null && remote.Count == 0 && fetch.LastHttpStatus is > 0 and not 200)
        {
            stravaError = $"strava_http_{fetch.LastHttpStatus}";
        }

        // #region agent log
        AgentDebugLog(
            "D",
            $"{nameof(HealthService)}.{nameof(SyncStravaActivitiesAsync)}:done",
            "strava_sync_counts",
            new
            {
                imported,
                updated,
                skipped,
                fetched = remote.Count,
                sum = imported + updated + skipped,
                stravaError,
                scanDates = scanned.Select(s => s.Date).Distinct().ToList(),
            });
        // #endregion

        return new StravaSyncResultDto(
            imported,
            updated,
            skipped,
            remote.Count,
            windowIso,
            StravaSyncMetadata.ApiBuild,
            stravaError,
            scanned);
    }

    public async Task<ActivityDto> CreateActivityAsync(
        CreateActivityRequest request,
        CancellationToken cancellationToken)
    {
        if (!DateOnly.TryParse(request.Date, out var occurredOn))
        {
            throw new ArgumentException("Data inválida (use AAAA-MM-DD).");
        }

        var name = request.Name.Trim();
        var type = request.Type.Trim();
        if (name.Length == 0 || type.Length == 0)
        {
            throw new ArgumentException("Informe nome e tipo da atividade.");
        }

        var externalSource = string.IsNullOrWhiteSpace(request.ExternalSource)
            ? null
            : request.ExternalSource.Trim().ToLowerInvariant();
        var externalId = string.IsNullOrWhiteSpace(request.ExternalId) ? null : request.ExternalId.Trim();

        if (externalSource is not null && externalId is not null)
        {
            var duplicate = await _db.Activities.AnyAsync(
                activity => activity.UserId == LocalIdentity.UserId
                    && activity.ExternalSource == externalSource
                    && activity.ExternalId == externalId,
                cancellationToken);

            if (duplicate)
            {
                throw new ArgumentException("Já existe atividade com esse externalId.");
            }
        }

        var entity = new Activity
        {
            UserId = LocalIdentity.UserId,
            Name = name,
            Type = type,
            DurationMinutes = Math.Max(0, request.DurationMinutes),
            DistanceKm = request.DistanceKm,
            Calories = request.Calories,
            OccurredOn = occurredOn,
            ExternalSource = externalSource,
            ExternalId = externalId,
        };

        _db.Activities.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return MapActivity(entity);
    }

    public async Task<bool> DeleteActivityAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await _db.Activities
            .FirstOrDefaultAsync(
                activity => activity.Id == id && activity.UserId == LocalIdentity.UserId,
                cancellationToken);

        if (entity is null)
        {
            return false;
        }

        if (string.Equals(entity.ExternalSource, StravaSource, StringComparison.OrdinalIgnoreCase)
            && !string.IsNullOrWhiteSpace(entity.ExternalId))
        {
            await UpsertStravaIgnoredAsync(entity.ExternalId.Trim(), cancellationToken);
        }

        _db.Activities.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<ActivityDto?> PatchActivityAsync(
        Guid id,
        PatchActivityRequest request,
        CancellationToken cancellationToken)
    {
        var entity = await _db.Activities.FirstOrDefaultAsync(
            activity => activity.Id == id && activity.UserId == LocalIdentity.UserId,
            cancellationToken);

        if (entity is null)
        {
            return null;
        }

        if (request.DurationMinutes.HasValue)
        {
            entity.DurationMinutes = Math.Max(0, request.DurationMinutes.Value);
        }

        if (request.Calories.HasValue)
        {
            entity.Calories = Math.Max(0, request.Calories.Value);
        }

        if (request.DistanceKm.HasValue)
        {
            entity.DistanceKm = Math.Max(0, request.DistanceKm.Value);
        }

        await _db.SaveChangesAsync(cancellationToken);
        return MapActivity(entity);
    }

    private static StravaSyncResultDto EmptyStravaSync(string windowStart, string error) =>
        new(0, 0, 0, 0, windowStart, StravaSyncMetadata.ApiBuild, error, []);

    // #region agent log
    private static void AgentDebugLog(
        string hypothesisId,
        string location,
        string message,
        object data)
    {
        try
        {
            var payload = System.Text.Json.JsonSerializer.Serialize(new
            {
                sessionId = "09a7c8",
                hypothesisId,
                location,
                message,
                data,
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            });
            System.IO.File.AppendAllText(
                @"c:\Users\Mathaus\Documents\Projetos\App Iphone\.cursor\debug-09a7c8.log",
                payload + Environment.NewLine);
        }
        catch
        {
            // ignore
        }
    }
    // #endregion

    private async Task UpsertStravaIgnoredAsync(string externalId, CancellationToken cancellationToken)
    {
        var exists = await _db.StravaIgnoredActivities.AnyAsync(
            entry => entry.UserId == LocalIdentity.UserId && entry.ExternalId == externalId,
            cancellationToken);

        if (exists)
        {
            return;
        }

        _db.StravaIgnoredActivities.Add(new StravaIgnoredActivity
        {
            UserId = LocalIdentity.UserId,
            ExternalId = externalId,
        });
    }

    private async Task<Activity?> LinkOrphanStravaActivityAsync(
        Activity mapped,
        CancellationToken cancellationToken)
    {
        var orphan = await _db.Activities
            .Where(activity => activity.UserId == LocalIdentity.UserId
                && activity.ExternalSource == null
                && activity.ExternalId == null
                && activity.OccurredOn == mapped.OccurredOn
                && activity.Name == mapped.Name)
            .FirstOrDefaultAsync(cancellationToken);

        return orphan;
    }

    private async Task NormalizeLegacyGymTypesAsync(CancellationToken cancellationToken)
    {
        var legacy = await _db.Activities
            .Where(activity => activity.UserId == LocalIdentity.UserId
                && (activity.Type == "Musculação" || activity.Type == "Musculacao"))
            .ToListAsync(cancellationToken);

        if (legacy.Count == 0)
        {
            return;
        }

        foreach (var activity in legacy)
        {
            activity.Type = "Academia";
        }

        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<Activity> MapStravaActivityAsync(
        StravaActivitySummary item,
        string accessToken,
        CancellationToken cancellationToken)
    {
        var occurredOn = DateOnly.FromDateTime(item.StartDateLocal);
        var type = MapStravaType(item.Type, item.SportType);
        var distanceKm = item.Distance > 0
            ? decimal.Round((decimal)item.Distance / 1000m, 2, MidpointRounding.AwayFromZero)
            : (decimal?)null;

        var movingSeconds = item.MovingTimeSeconds;
        var elapsedSeconds = item.ElapsedTimeSeconds;
        var calories = item.Calories;

        if (!calories.HasValue)
        {
            var detail = await _strava.GetActivityDetailAsync(item.Id, accessToken, cancellationToken);
            if (detail is not null)
            {
                calories = detail.Calories;
                movingSeconds = Math.Max(movingSeconds, detail.MovingTimeSeconds);
                elapsedSeconds = Math.Max(elapsedSeconds, detail.ElapsedTimeSeconds);
            }
        }

        return new Activity
        {
            UserId = LocalIdentity.UserId,
            Name = string.IsNullOrWhiteSpace(item.Name) ? type : item.Name,
            Type = type,
            DurationMinutes = ResolveDurationMinutes(movingSeconds, elapsedSeconds),
            DistanceKm = distanceKm,
            Calories = calories.HasValue ? (int)Math.Round(calories.Value) : null,
            OccurredOn = occurredOn,
            ExternalSource = StravaSource,
            ExternalId = item.Id.ToString(),
        };
    }

    private static bool MergeStravaActivity(Activity existing, Activity mapped)
    {
        var changed = false;

        if (mapped.DurationMinutes > 0 && existing.DurationMinutes != mapped.DurationMinutes)
        {
            existing.DurationMinutes = mapped.DurationMinutes;
            changed = true;
        }

        if (mapped.Calories.HasValue && existing.Calories != mapped.Calories)
        {
            existing.Calories = mapped.Calories;
            changed = true;
        }

        if (mapped.DistanceKm.HasValue && existing.DistanceKm != mapped.DistanceKm)
        {
            existing.DistanceKm = mapped.DistanceKm;
            changed = true;
        }

        if (!string.Equals(existing.Type, mapped.Type, StringComparison.Ordinal)
            && !string.IsNullOrWhiteSpace(mapped.Type))
        {
            existing.Type = mapped.Type;
            changed = true;
        }

        if (!string.Equals(existing.Name, mapped.Name, StringComparison.Ordinal)
            && !string.IsNullOrWhiteSpace(mapped.Name))
        {
            existing.Name = mapped.Name;
            changed = true;
        }

        if (existing.OccurredOn != mapped.OccurredOn)
        {
            existing.OccurredOn = mapped.OccurredOn;
            changed = true;
        }

        return changed;
    }

    private static int ResolveDurationMinutes(int movingSeconds, int elapsedSeconds)
    {
        var totalSeconds = Math.Max(movingSeconds, elapsedSeconds);
        if (totalSeconds <= 0)
        {
            return 0;
        }

        return Math.Max(1, (int)Math.Round(totalSeconds / 60.0, MidpointRounding.AwayFromZero));
    }

    private async Task<HealthSummaryDto> BuildSummaryAsync(
        UserSettings settings,
        CancellationToken cancellationToken)
    {
        var today = WellnessTime.TodayInSaoPaulo();
        var weekStart = WellnessTime.StartOfWeek(today);
        var monthStart = new DateOnly(today.Year, today.Month, 1);
        var activities = await _db.Activities
            .AsNoTracking()
            .Where(activity => activity.UserId == LocalIdentity.UserId)
            .ToListAsync(cancellationToken);

        var workoutsThisWeek = activities.Count(activity =>
            activity.OccurredOn >= weekStart && activity.OccurredOn <= today);

        var monthActivities = activities
            .Where(activity => activity.OccurredOn >= monthStart && activity.OccurredOn <= today)
            .ToList();

        var workoutsThisMonth = monthActivities.Count;
        var totalDistance = monthActivities
            .Where(activity => activity.DistanceKm.HasValue)
            .Sum(activity => activity.DistanceKm!.Value);
        var totalCalories = monthActivities
            .Where(activity => activity.Calories.HasValue)
            .Sum(activity => activity.Calories!.Value);
        var topType = monthActivities
            .GroupBy(activity => activity.Type)
            .OrderByDescending(group => group.Count())
            .Select(group => group.Key)
            .FirstOrDefault();

        var last = activities.OrderByDescending(activity => activity.OccurredOn).FirstOrDefault();
        var daysSince = last is null
            ? int.MaxValue
            : today.DayNumber - last.OccurredOn.DayNumber;

        var weeklyTarget = ResolveWeeklyWorkoutTarget(settings);
        var bmi = CalculateBmi(settings.HeightCm, settings.WeightKg);
        var weightTrend = await CalculateWeightTrendAsync(cancellationToken);

        return new HealthSummaryDto(
            workoutsThisWeek,
            weeklyTarget,
            daysSince == int.MaxValue ? 0 : daysSince,
            last?.OccurredOn.ToString("yyyy-MM-dd"),
            settings.HeightCm,
            settings.WeightKg,
            bmi,
            settings.BodyFatPercent,
            settings.WaistCm,
            settings.WorkoutReminderAfterDays,
            workoutsThisMonth,
            decimal.Round(totalDistance, 2, MidpointRounding.AwayFromZero),
            totalCalories,
            topType,
            weightTrend);
    }

    private async Task<decimal?> CalculateWeightTrendAsync(CancellationToken cancellationToken)
    {
        var cutoff = WellnessTime.TodayInSaoPaulo().AddDays(-30);
        var history = await _db.WeightMeasurements
            .AsNoTracking()
            .Where(item => item.UserId == LocalIdentity.UserId && item.RecordedOn >= cutoff)
            .OrderBy(item => item.RecordedOn)
            .ToListAsync(cancellationToken);

        if (history.Count < 2)
        {
            return null;
        }

        var delta = history[^1].WeightKg - history[0].WeightKg;
        return decimal.Round(delta, 1, MidpointRounding.AwayFromZero);
    }

    private async Task UpsertWeightMeasurementAsync(
        decimal weightKg,
        DateOnly recordedOn,
        CancellationToken cancellationToken)
    {
        var existing = await _db.WeightMeasurements.FirstOrDefaultAsync(
            item => item.UserId == LocalIdentity.UserId && item.RecordedOn == recordedOn,
            cancellationToken);

        if (existing is null)
        {
            _db.WeightMeasurements.Add(new WeightMeasurement
            {
                UserId = LocalIdentity.UserId,
                WeightKg = weightKg,
                RecordedOn = recordedOn,
            });
        }
        else
        {
            existing.WeightKg = weightKg;
        }
    }

    private async Task<UserSettings> GetOrCreateSettingsAsync(CancellationToken cancellationToken)
    {
        var settings = await _db.UserSettings
            .FirstOrDefaultAsync(item => item.UserId == LocalIdentity.UserId, cancellationToken);

        if (settings is not null)
        {
            return settings;
        }

        settings = new UserSettings
        {
            UserId = LocalIdentity.UserId,
            Currency = "BRL",
            TimeZone = "America/Sao_Paulo",
            WeeklyWorkoutTarget = 4,
            WorkoutReminderAfterDays = 3,
        };
        _db.UserSettings.Add(settings);
        await _db.SaveChangesAsync(cancellationToken);
        return settings;
    }

    private static int ResolveWeeklyWorkoutTarget(UserSettings settings) =>
        Math.Clamp(settings.WeeklyWorkoutTarget > 0 ? settings.WeeklyWorkoutTarget : 4, 1, 14);

    private static string MapStravaType(string type, string? sportType)
    {
        var value = (sportType ?? type).ToLowerInvariant().Replace(" ", string.Empty);
        var typeOnly = type.ToLowerInvariant().Replace(" ", string.Empty);

        if (value is "workout" or "weighttraining" or "strengthtraining" or "crossfit" or "highintensityintervaltraining"
            || typeOnly is "workout" or "weighttraining")
        {
            return "Academia";
        }

        return value switch
        {
            "run" or "virtualrun" => "Corrida",
            "ride" or "virtualride" => "Ciclismo",
            "swim" => "Natação",
            "hike" or "walk" => "Trilha",
            _ when type.Contains("muscul", StringComparison.OrdinalIgnoreCase) => "Academia",
            _ => "Corrida",
        };
    }

    private static decimal? CalculateBmi(decimal? heightCm, decimal? weightKg)
    {
        if (!heightCm.HasValue || !weightKg.HasValue || heightCm <= 0)
        {
            return null;
        }

        var heightM = heightCm.Value / 100m;
        var bmi = weightKg.Value / (heightM * heightM);
        return decimal.Round(bmi, 1, MidpointRounding.AwayFromZero);
    }

    private static ActivityDto MapActivity(Activity entity) =>
        new(
            entity.Id.ToString(),
            entity.Name,
            entity.Type,
            entity.DurationMinutes,
            entity.DistanceKm,
            entity.Calories,
            entity.OccurredOn.ToString("yyyy-MM-dd"));
}
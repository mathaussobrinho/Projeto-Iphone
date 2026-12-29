using Assistente.Application.Wellness;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/health-data")]
public sealed class HealthDataController : ControllerBase
{
    private readonly IHealthService _health;

    public HealthDataController(IHealthService health)
    {
        _health = health;
    }

    [HttpGet("activities")]
    public async Task<ActionResult<IReadOnlyList<ActivityDto>>> Activities(CancellationToken cancellationToken)
    {
        return Ok(await _health.ListActivitiesAsync(cancellationToken));
    }

    [HttpGet("summary")]
    public async Task<ActionResult<HealthSummaryDto>> Summary(CancellationToken cancellationToken)
    {
        return Ok(await _health.GetSummaryAsync(cancellationToken));
    }

    [HttpPatch("profile")]
    public async Task<ActionResult<HealthSummaryDto>> UpdateProfile(
        [FromBody] UpdateHealthProfileRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _health.UpdateProfileAsync(request, cancellationToken));
    }

    [HttpGet("weight-history")]
    public async Task<ActionResult<IReadOnlyList<WeightHistoryEntryDto>>> WeightHistory(
        CancellationToken cancellationToken)
    {
        return Ok(await _health.ListWeightHistoryAsync(cancellationToken));
    }

    [HttpPost("weight-log")]
    public async Task<ActionResult<HealthSummaryDto>> LogWeight(
        [FromBody] LogWeightRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _health.LogWeightAsync(request, cancellationToken));
    }

    [HttpPost("sync/strava")]
    public async Task<ActionResult<StravaSyncResultDto>> SyncStrava(CancellationToken cancellationToken)
    {
        return Ok(await _health.SyncStravaActivitiesAsync(cancellationToken));
    }

    [HttpPost("activities")]
    public async Task<ActionResult<ActivityDto>> CreateActivity(
        [FromBody] CreateActivityRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var item = await _health.CreateActivityAsync(request, cancellationToken);
            return CreatedAtAction(nameof(Activities), new { id = item.Id }, item);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }

    [HttpPatch("activities/{id:guid}")]
    public async Task<ActionResult<ActivityDto>> PatchActivity(
        Guid id,
        [FromBody] PatchActivityRequest request,
        CancellationToken cancellationToken)
    {
        var item = await _health.PatchActivityAsync(id, request, cancellationToken);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpDelete("activities/{id:guid}")]
    public async Task<IActionResult> DeleteActivity(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await _health.DeleteActivityAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound(new { error = "not found" });
    }
}
using Assistente.Application.Monitoring;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/monitoring")]
public sealed class MonitoringController : ControllerBase
{
    private readonly IMonitoringService _monitoring;

    public MonitoringController(IMonitoringService monitoring)
    {
        _monitoring = monitoring;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<MonitoringSummaryDto>> Summary(CancellationToken cancellationToken)
    {
        return Ok(await _monitoring.GetSummaryAsync(cancellationToken));
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<MonitoringSummaryDto>> Refresh(CancellationToken cancellationToken)
    {
        return Ok(await _monitoring.RefreshAsync(cancellationToken));
    }

    [HttpPost("notifications/{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken cancellationToken)
    {
        await _monitoring.MarkReadAsync(id, cancellationToken);
        return NoContent();
    }
}
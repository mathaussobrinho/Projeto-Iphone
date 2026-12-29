namespace Assistente.Application.Monitoring;

public sealed record MonitoringAlertDto(
    string Id,
    string Severity,
    string Title,
    string Body,
    string Source,
    string CreatedAt);

public sealed record MonitoringSummaryDto(
    IReadOnlyList<MonitoringAlertDto> Alerts,
    string Digest,
    int UnreadCount);

public interface IMonitoringService
{
    Task<MonitoringSummaryDto> GetSummaryAsync(CancellationToken cancellationToken);

    Task<MonitoringSummaryDto> RefreshAsync(CancellationToken cancellationToken);

    Task MarkReadAsync(Guid notificationId, CancellationToken cancellationToken);
}
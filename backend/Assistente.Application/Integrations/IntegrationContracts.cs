namespace Assistente.Application.Integrations;

public sealed record IntegrationProviderDto(
    string Id,
    string Name,
    string Description,
    bool Enabled,
    bool Connected,
    string StatusMessage,
    string? SetupHint);

public sealed record IntegrationConnectResultDto(
    string ProviderId,
    string Status,
    string Message,
    string? AuthorizeUrl,
    string? SetupHint);

public interface IIntegrationService
{
    Task<IReadOnlyList<IntegrationProviderDto>> ListAsync(CancellationToken cancellationToken);

    Task<IntegrationProviderDto?> SetEnabledAsync(string providerId, bool enabled, CancellationToken cancellationToken);

    Task<IntegrationConnectResultDto?> StartConnectAsync(string providerId, CancellationToken cancellationToken);

    Task<IntegrationOAuthCallbackResult?> CompleteStravaOAuthAsync(
        string? code,
        string? error,
        CancellationToken cancellationToken);
}

public sealed record IntegrationOAuthCallbackResult(bool Success, string Message);
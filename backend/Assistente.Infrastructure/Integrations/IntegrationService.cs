using Assistente.Application.Integrations;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Integrations;

public sealed class IntegrationService : IIntegrationService
{
    private static readonly (IntegrationProvider Provider, string Name, string Description, string SetupHint)[] Catalog =
    [
        (IntegrationProvider.Strava, "Strava", "Sincronizar atividades físicas automaticamente.", "Cadastre um app em strava.com/settings/api e configure o OAuth no servidor."),
        (IntegrationProvider.Gmail, "Gmail", "Resumos de e-mails importantes (API oficial Google).", "Use o Google Cloud Console com escopos gmail.readonly."),
        (IntegrationProvider.GoogleCalendar, "Google Calendar", "Compromissos do dia na rotina.", "Configure OAuth do Calendar API no Google Cloud."),
        (IntegrationProvider.Wellhub, "Wellhub", "Academias e benefícios corporativos.", "Disponível quando a API oficial for validada para sua conta."),
    ];

    private readonly AppDbContext _db;
    private readonly StravaOAuthClient _strava;

    public IntegrationService(AppDbContext db, StravaOAuthClient strava)
    {
        _db = db;
        _strava = strava;
    }

    public async Task<IReadOnlyList<IntegrationProviderDto>> ListAsync(CancellationToken cancellationToken)
    {
        await EnsureRowsAsync(cancellationToken);
        var rows = await _db.Integrations
            .AsNoTracking()
            .Include(integration => integration.Token)
            .Where(integration => integration.UserId == LocalIdentity.UserId)
            .ToListAsync(cancellationToken);

        return Catalog
            .Select(item =>
            {
                var row = rows.FirstOrDefault(entry => entry.Provider == item.Provider);
                var connected = row?.Token is not null && !string.IsNullOrWhiteSpace(row.Token.ProtectedValue);
                var enabled = row?.Enabled ?? false;
                return new IntegrationProviderDto(
                    item.Provider.ToString(),
                    item.Name,
                    item.Description,
                    enabled,
                    connected,
                    BuildStatus(enabled, connected),
                    item.SetupHint);
            })
            .ToList();
    }

    public async Task<IntegrationProviderDto?> SetEnabledAsync(
        string providerId,
        bool enabled,
        CancellationToken cancellationToken)
    {
        if (!Enum.TryParse<IntegrationProvider>(providerId, true, out var provider))
        {
            return null;
        }

        await EnsureRowsAsync(cancellationToken);
        var row = await _db.Integrations
            .Include(integration => integration.Token)
            .FirstOrDefaultAsync(
                integration => integration.UserId == LocalIdentity.UserId && integration.Provider == provider,
                cancellationToken);

        if (row is null)
        {
            return null;
        }

        row.Enabled = enabled;
        await _db.SaveChangesAsync(cancellationToken);

        var catalog = Catalog.First(item => item.Provider == provider);
        var connected = row.Token is not null && !string.IsNullOrWhiteSpace(row.Token.ProtectedValue);
        return new IntegrationProviderDto(
            provider.ToString(),
            catalog.Name,
            catalog.Description,
            row.Enabled,
            connected,
            BuildStatus(row.Enabled, connected),
            catalog.SetupHint);
    }

    public async Task<IntegrationConnectResultDto?> StartConnectAsync(
        string providerId,
        CancellationToken cancellationToken)
    {
        if (!Enum.TryParse<IntegrationProvider>(providerId, true, out var provider))
        {
            return null;
        }

        var updated = await SetEnabledAsync(providerId, true, cancellationToken);
        if (updated is null)
        {
            return null;
        }

        var catalog = Catalog.First(item => item.Provider == provider);

        if (updated.Connected)
        {
            return new IntegrationConnectResultDto(
                providerId,
                "connected",
                "Esta integração já está autenticada no servidor.",
                null,
                null);
        }

        if (provider == IntegrationProvider.Strava && _strava.IsConfigured)
        {
            var authorizeUrl = _strava.BuildAuthorizeUrl();
            AgentDebugLog.Write(
                "IntegrationService.StartConnectAsync",
                "strava authorize url",
                new { hasUrl = !string.IsNullOrEmpty(authorizeUrl) },
                "E");

            return new IntegrationConnectResultDto(
                providerId,
                "pending_oauth",
                "Abra o Strava no navegador, autorize o app e volte ao assistente.",
                authorizeUrl,
                catalog.SetupHint);
        }

        var message = provider switch
        {
            IntegrationProvider.Strava =>
                "Strava ligado. Configure ClientId, ClientSecret e RedirectUri em appsettings.Development.json e reinicie a API.",
            IntegrationProvider.Gmail or IntegrationProvider.GoogleCalendar =>
                "Serviço ligado. Configure o OAuth no Google Cloud e no appsettings do backend.",
            _ =>
                "Integração ligada. Siga as instruções abaixo e consulte a documentação do provedor.",
        };

        return new IntegrationConnectResultDto(
            providerId,
            "pending_oauth",
            message,
            null,
            catalog.SetupHint);
    }

    public async Task<IntegrationOAuthCallbackResult?> CompleteStravaOAuthAsync(
        string? code,
        string? error,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(error))
        {
            AgentDebugLog.Write(
                "IntegrationService.CompleteStravaOAuthAsync",
                "strava oauth error",
                new { error },
                "F");
            return new IntegrationOAuthCallbackResult(false, $"Strava recusou: {error}");
        }

        if (string.IsNullOrWhiteSpace(code))
        {
            return new IntegrationOAuthCallbackResult(false, "Código de autorização ausente.");
        }

        if (!_strava.IsConfigured)
        {
            return new IntegrationOAuthCallbackResult(false, "Strava não está configurado no servidor.");
        }

        var tokenResponse = await _strava.ExchangeAuthorizationCodeAsync(code, cancellationToken);
        if (tokenResponse is null || string.IsNullOrWhiteSpace(tokenResponse.AccessToken))
        {
            AgentDebugLog.Write(
                "IntegrationService.CompleteStravaOAuthAsync",
                "token exchange failed",
                new { ok = false },
                "F");
            return new IntegrationOAuthCallbackResult(
                false,
                "Não foi possível trocar o código por token. Confira Client Secret e Redirect URI.");
        }

        await EnsureRowsAsync(cancellationToken);
        var row = await _db.Integrations
            .Include(integration => integration.Token)
            .FirstOrDefaultAsync(
                integration =>
                    integration.UserId == LocalIdentity.UserId
                    && integration.Provider == IntegrationProvider.Strava,
                cancellationToken);

        if (row is null)
        {
            return null;
        }

        row.Enabled = true;
        var payload = IntegrationTokenPayload.SerializeStrava(
            tokenResponse.AccessToken,
            tokenResponse.RefreshToken);

        if (row.Token is null)
        {
            row.Token = new IntegrationToken
            {
                IntegrationId = row.Id,
                ProtectedValue = payload,
                ExpiresAt = DateTimeOffset.FromUnixTimeSeconds(tokenResponse.ExpiresAt),
            };
            _db.IntegrationTokens.Add(row.Token);
        }
        else
        {
            row.Token.ProtectedValue = payload;
            row.Token.ExpiresAt = DateTimeOffset.FromUnixTimeSeconds(tokenResponse.ExpiresAt);
        }

        await _db.SaveChangesAsync(cancellationToken);

        AgentDebugLog.Write(
            "IntegrationService.CompleteStravaOAuthAsync",
            "token saved",
            new { ok = true, expiresAt = tokenResponse.ExpiresAt },
            "F");

        return new IntegrationOAuthCallbackResult(true, "Strava conectado com sucesso.");
    }

    private async Task EnsureRowsAsync(CancellationToken cancellationToken)
    {
        var existing = await _db.Integrations
            .Where(integration => integration.UserId == LocalIdentity.UserId)
            .Select(integration => integration.Provider)
            .ToListAsync(cancellationToken);

        foreach (var item in Catalog.Select(entry => entry.Provider).Except(existing))
        {
            _db.Integrations.Add(new Integration
            {
                UserId = LocalIdentity.UserId,
                Provider = item,
                Enabled = false,
            });
        }

        if (_db.ChangeTracker.HasChanges())
        {
            await _db.SaveChangesAsync(cancellationToken);
        }
    }

    private static string BuildStatus(bool enabled, bool connected)
    {
        if (!enabled)
        {
            return "Desligada";
        }

        return connected
            ? "Ligada e autenticada"
            : "Ligada — falta autenticar no servidor (Fase 7)";
    }
}
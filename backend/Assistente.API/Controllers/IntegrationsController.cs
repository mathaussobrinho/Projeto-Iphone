using Assistente.Application.Integrations;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/integrations")]
public sealed class IntegrationsController : ControllerBase
{
    private readonly IIntegrationService _integrations;

    public IntegrationsController(IIntegrationService integrations)
    {
        _integrations = integrations;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<IntegrationProviderDto>>> List(CancellationToken cancellationToken)
    {
        return Ok(await _integrations.ListAsync(cancellationToken));
    }

    [HttpPut("{providerId}/enabled")]
    public async Task<ActionResult<IntegrationProviderDto>> SetEnabled(
        string providerId,
        [FromBody] SetIntegrationEnabledRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _integrations.SetEnabledAsync(providerId, request.Enabled, cancellationToken);
        return result is null ? NotFound(new { error = "Integração não encontrada." }) : Ok(result);
    }

    [HttpPost("{providerId}/connect")]
    public async Task<ActionResult<IntegrationConnectResultDto>> Connect(
        string providerId,
        CancellationToken cancellationToken)
    {
        var result = await _integrations.StartConnectAsync(providerId, cancellationToken);
        return result is null ? NotFound(new { error = "Integração não encontrada." }) : Ok(result);
    }

    [HttpGet("strava/callback")]
    public async Task<IActionResult> StravaCallback(
        [FromQuery] string? code,
        [FromQuery] string? error,
        CancellationToken cancellationToken)
    {
        var result = await _integrations.CompleteStravaOAuthAsync(code, error, cancellationToken);
        if (result is null)
        {
            return NotFound();
        }

        var title = result.Success ? "Strava conectado" : "Falha na conexão";
        var html =
            "<!DOCTYPE html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"/>"
            + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"/>"
            + $"<title>{title}</title>"
            + "<style>body{font-family:system-ui;background:#0f1419;color:#e8eef2;padding:24px;line-height:1.5}"
            + "h1{color:#fc4c02}</style></head><body>"
            + $"<h1>{title}</h1><p>{result.Message}</p>"
            + "<p>Pode fechar esta aba e voltar ao app.</p></body></html>";

        return Content(html, "text/html; charset=utf-8");
    }
}

public sealed record SetIntegrationEnabledRequest(bool Enabled);
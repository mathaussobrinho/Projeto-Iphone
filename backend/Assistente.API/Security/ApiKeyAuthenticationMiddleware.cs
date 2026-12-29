using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;

namespace Assistente.API.Security;

public sealed class ApiKeyAuthenticationMiddleware
{
    private static readonly string[] ExemptExactPaths =
    [
        "/health",
        "/openapi.json",
        "/openapi/v1.json",
    ];

    private readonly RequestDelegate _next;
    private readonly ExternalAccessOptions _options;

    public ApiKeyAuthenticationMiddleware(RequestDelegate next, IOptions<ExternalAccessOptions> options)
    {
        _next = next;
        _options = options.Value;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (!_options.IsEnabled || IsExempt(context.Request))
        {
            await _next(context);
            return;
        }

        if (!TryReadBearerToken(context.Request, out var token)
            || !FixedTimeEquals(_options.ApiKey!, token))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Token inválido ou ausente. Use Authorization: Bearer <sua-chave>." });
            return;
        }

        await _next(context);
    }

    private static bool IsExempt(HttpRequest request)
    {
        if (!string.Equals(request.Method, "GET", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(request.Method, "POST", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var path = request.Path.Value ?? string.Empty;
        if (ExemptExactPaths.Any(exempt => string.Equals(path, exempt, StringComparison.OrdinalIgnoreCase)))
        {
            return true;
        }

        return path.StartsWith("/api/integrations/strava/callback", StringComparison.OrdinalIgnoreCase);
    }

    private static bool TryReadBearerToken(HttpRequest request, out string token)
    {
        token = string.Empty;
        if (!request.Headers.TryGetValue("Authorization", out var values))
        {
            return false;
        }

        var header = values.ToString();
        if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        token = header["Bearer ".Length..].Trim();
        return token.Length > 0;
    }

    private static bool FixedTimeEquals(string expected, string provided)
    {
        var expectedBytes = Encoding.UTF8.GetBytes(expected);
        var providedBytes = Encoding.UTF8.GetBytes(provided);
        return expectedBytes.Length == providedBytes.Length
            && CryptographicOperations.FixedTimeEquals(expectedBytes, providedBytes);
    }
}
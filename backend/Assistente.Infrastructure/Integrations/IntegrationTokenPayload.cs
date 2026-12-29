using System.Text.Json;

namespace Assistente.Infrastructure.Integrations;

internal static class IntegrationTokenPayload
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static string SerializeStrava(string accessToken, string refreshToken) =>
        JsonSerializer.Serialize(new StravaTokenPayload(accessToken, refreshToken), JsonOptions);

    public static bool TryDeserializeStrava(string? payload, out string accessToken) =>
        TryDeserializeStrava(payload, out accessToken, out _);

    public static bool TryDeserializeStrava(string? payload, out string accessToken, out string? refreshToken)
    {
        accessToken = string.Empty;
        refreshToken = null;
        if (string.IsNullOrWhiteSpace(payload))
        {
            return false;
        }

        try
        {
            var token = JsonSerializer.Deserialize<StravaTokenPayload>(payload, JsonOptions);
            if (token is null || string.IsNullOrWhiteSpace(token.AccessToken))
            {
                return false;
            }

            accessToken = token.AccessToken;
            refreshToken = string.IsNullOrWhiteSpace(token.RefreshToken) ? null : token.RefreshToken;
            return true;
        }
        catch
        {
            return false;
        }
    }

    private sealed record StravaTokenPayload(string AccessToken, string RefreshToken);
}
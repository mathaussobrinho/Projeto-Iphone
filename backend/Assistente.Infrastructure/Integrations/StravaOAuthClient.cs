using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Assistente.Application.Integrations;
using Microsoft.Extensions.Options;

namespace Assistente.Infrastructure.Integrations;

public sealed class StravaOAuthClient
{
    private readonly HttpClient _http;
    private readonly StravaIntegrationOptions _options;

    public StravaOAuthClient(HttpClient http, IOptions<StravaIntegrationOptions> options)
    {
        _http = http;
        _options = options.Value;
    }

    public bool IsConfigured => _options.IsConfigured;

    public string BuildAuthorizeUrl()
    {
        return string.Join(
            "&",
            [
                "https://www.strava.com/oauth/authorize?response_type=code",
                $"client_id={Uri.EscapeDataString(_options.ClientId)}",
                $"redirect_uri={Uri.EscapeDataString(_options.RedirectUri)}",
                "approval_prompt=auto",
                $"scope={Uri.EscapeDataString(_options.Scope)}",
            ]);
    }

    public async Task<StravaOAuthTokenResponse?> ExchangeAuthorizationCodeAsync(
        string code,
        CancellationToken cancellationToken)
    {
        using var form = new FormUrlEncodedContent(
        [
            new KeyValuePair<string, string>("client_id", _options.ClientId),
            new KeyValuePair<string, string>("client_secret", _options.ClientSecret),
            new KeyValuePair<string, string>("code", code),
            new KeyValuePair<string, string>("grant_type", "authorization_code"),
        ]);

        using var response = await _http.PostAsync(
            "https://www.strava.com/oauth/token",
            form,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            return null;
        }

        return await response.Content.ReadFromJsonAsync<StravaOAuthTokenResponse>(cancellationToken);
    }

    public async Task<StravaOAuthTokenResponse?> RefreshAccessTokenAsync(
        string refreshToken,
        CancellationToken cancellationToken)
    {
        using var form = new FormUrlEncodedContent(
        [
            new KeyValuePair<string, string>("client_id", _options.ClientId),
            new KeyValuePair<string, string>("client_secret", _options.ClientSecret),
            new KeyValuePair<string, string>("refresh_token", refreshToken),
            new KeyValuePair<string, string>("grant_type", "refresh_token"),
        ]);

        using var response = await _http.PostAsync(
            "https://www.strava.com/oauth/token",
            form,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            return null;
        }

        return await response.Content.ReadFromJsonAsync<StravaOAuthTokenResponse>(cancellationToken);
    }

    public async Task<StravaActivitiesFetchResult> ListActivitiesAfterAsync(
        string accessToken,
        long afterUnixSeconds,
        CancellationToken cancellationToken)
    {
        const int perPage = 50;
        const int maxPages = 20;
        var all = new List<StravaActivitySummary>();
        var lastStatus = 0;
        string? error = null;

        for (var page = 1; page <= maxPages; page++)
        {
            using var request = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://www.strava.com/api/v3/athlete/activities?after={afterUnixSeconds}&per_page={perPage}&page={page}");
            request.Headers.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", accessToken);

            using var response = await _http.SendAsync(request, cancellationToken);
            lastStatus = (int)response.StatusCode;

            if (!response.IsSuccessStatusCode)
            {
                error = $"strava_http_{lastStatus}";
                break;
            }

            var items = await response.Content.ReadFromJsonAsync<List<StravaActivitySummary>>(
                cancellationToken);

            if (items is null || items.Count == 0)
            {
                break;
            }

            all.AddRange(items);

            if (items.Count < perPage)
            {
                break;
            }
        }

        return new StravaActivitiesFetchResult(all, lastStatus, error);
    }

    public async Task<StravaActivityDetail?> GetActivityDetailAsync(
        long activityId,
        string accessToken,
        CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"https://www.strava.com/api/v3/activities/{activityId}");
        request.Headers.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await _http.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            return null;
        }

        return await response.Content.ReadFromJsonAsync<StravaActivityDetail>(cancellationToken);
    }
}

public sealed class StravaActivitySummary
{
    [JsonPropertyName("id")]
    public long Id { get; set; }

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("sport_type")]
    public string? SportType { get; set; }

    [JsonPropertyName("distance")]
    public float Distance { get; set; }

    [JsonPropertyName("moving_time")]
    public int MovingTimeSeconds { get; set; }

    [JsonPropertyName("elapsed_time")]
    public int ElapsedTimeSeconds { get; set; }

    [JsonPropertyName("start_date_local")]
    public DateTime StartDateLocal { get; set; }

    [JsonPropertyName("calories")]
    public float? Calories { get; set; }
}

public sealed class StravaActivityDetail
{
    [JsonPropertyName("id")]
    public long Id { get; set; }

    [JsonPropertyName("moving_time")]
    public int MovingTimeSeconds { get; set; }

    [JsonPropertyName("elapsed_time")]
    public int ElapsedTimeSeconds { get; set; }

    [JsonPropertyName("calories")]
    public float? Calories { get; set; }
}

public sealed record StravaActivitiesFetchResult(
    IReadOnlyList<StravaActivitySummary> Activities,
    int LastHttpStatus,
    string? Error);

public sealed class StravaOAuthTokenResponse
{
    [JsonPropertyName("access_token")]
    public string AccessToken { get; set; } = string.Empty;

    [JsonPropertyName("refresh_token")]
    public string RefreshToken { get; set; } = string.Empty;

    [JsonPropertyName("expires_at")]
    public long ExpiresAt { get; set; }
}
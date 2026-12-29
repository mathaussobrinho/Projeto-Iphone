using System.Diagnostics;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Options;

namespace Assistente.AI;

public sealed class OllamaChatProvider : IChatProvider
{
  private static readonly JsonSerializerOptions JsonOptions = new()
  {
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
  };

  private readonly HttpClient _http;
  private readonly OllamaOptions _options;

  public OllamaChatProvider(HttpClient http, IOptions<AiOptions> options)
  {
    _http = http;
    _options = options.Value.Ollama;
    _http.BaseAddress = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
    _http.Timeout = TimeSpan.FromSeconds(Math.Clamp(_options.TimeoutSeconds, 15, 600));
  }

  public string Name => "Ollama";

  public async Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
  {
    try
    {
      using var response = await _http.GetAsync("api/tags", cancellationToken);
      return response.IsSuccessStatusCode;
    }
    catch
    {
      return false;
    }
  }

  public async Task<ChatCompletionResult> CompleteAsync(
    ChatCompletionRequest request,
    CancellationToken cancellationToken)
  {
    var messageCount = request.Messages.Count;
    var totalChars = request.Messages.Sum(turn => turn.Content.Length);
    // #region agent log
    AgentDebugLog.Write(
      "H1",
      "OllamaChatProvider.CompleteAsync",
      "ollama-request-start",
      new
      {
        model = _options.Model,
        messageCount,
        totalChars,
        timeoutSeconds = _options.TimeoutSeconds,
        think = _options.Think,
        keepAlive = _options.KeepAlive,
      });
    // #endregion
    var payload = new
    {
      model = _options.Model,
      stream = false,
      think = _options.Think,
      keep_alive = _options.KeepAlive,
      messages = request.Messages.Select(turn => new
      {
        role = turn.Role switch
        {
          ChatRole.System => "system",
          ChatRole.Assistant => "assistant",
          _ => "user",
        },
        content = turn.Content,
      }),
    };

    var stopwatch = Stopwatch.StartNew();
    using var response = await _http.PostAsJsonAsync("api/chat", payload, JsonOptions, cancellationToken);
    stopwatch.Stop();
    if (!response.IsSuccessStatusCode)
    {
      var body = await response.Content.ReadAsStringAsync(cancellationToken);
      // #region agent log
      AgentDebugLog.Write(
        "H4",
        "OllamaChatProvider.CompleteAsync",
        "ollama-http-error",
        new { status = (int)response.StatusCode, durationMs = stopwatch.ElapsedMilliseconds, bodyLength = body.Length });
      // #endregion
      throw new InvalidOperationException(
        $"Ollama respondeu com {(int)response.StatusCode}. Confira se o modelo {_options.Model} está instalado. {body}");
    }

    var parsed = await response.Content.ReadFromJsonAsync<OllamaChatResponse>(JsonOptions, cancellationToken);
    var content = parsed?.Message?.Content?.Trim();
    if (string.IsNullOrWhiteSpace(content))
    {
      throw new InvalidOperationException("O Ollama não retornou texto na resposta.");
    }

    // #region agent log
    AgentDebugLog.Write(
      "H1",
      "OllamaChatProvider.CompleteAsync",
      "ollama-request-finished",
      new { durationMs = stopwatch.ElapsedMilliseconds, responseChars = content.Length });
    // #endregion
    return new ChatCompletionResult(content, Name, Simulated: false);
  }

  private sealed class OllamaChatResponse
  {
    public OllamaChatMessage? Message { get; set; }
  }

  private sealed class OllamaChatMessage
  {
    public string? Content { get; set; }
  }
}
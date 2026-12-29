using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Options;

namespace Assistente.AI;

/// <summary>
/// IA na nuvem via Groq (API compatível com OpenAI), plano gratuito.
/// A chave vem só de variável de ambiente (GROQ_API_KEY) / configuração do
/// servidor — nunca do repo, nunca do app mobile, nunca vai pra log.
/// </summary>
public sealed class GroqChatProvider : IChatProvider
{
  private static readonly JsonSerializerOptions JsonOptions = new()
  {
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
  };

  private readonly HttpClient _http;
  private readonly GroqOptions _options;

  public GroqChatProvider(HttpClient http, IOptions<AiOptions> options)
  {
    _http = http;
    _options = options.Value.Groq;
    _http.BaseAddress = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
    _http.Timeout = TimeSpan.FromSeconds(Math.Clamp(_options.TimeoutSeconds, 10, 300));
  }

  public string Name => "Groq";

  public bool HasApiKey => !string.IsNullOrWhiteSpace(_options.ApiKey);

  public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
  {
    // Sem chamada de rede a cada mensagem: chave configurada = provedor ativo.
    // Se a Groq falhar na hora de responder, o Composite cai pro resumo do banco.
    return Task.FromResult(HasApiKey);
  }

  public async Task<ChatCompletionResult> CompleteAsync(
    ChatCompletionRequest request,
    CancellationToken cancellationToken)
  {
    if (!HasApiKey)
    {
      throw new InvalidOperationException("GROQ_API_KEY não configurada no servidor.");
    }

    var payload = new
    {
      model = _options.Model,
      temperature = 0.4,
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

    using var httpRequest = new HttpRequestMessage(HttpMethod.Post, "chat/completions")
    {
      Content = JsonContent.Create(payload, options: JsonOptions),
    };
    httpRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey!.Trim());

    using var response = await _http.SendAsync(httpRequest, cancellationToken);
    if (!response.IsSuccessStatusCode)
    {
      // Só o status: corpo de erro e chave nunca vão pra exceção/log.
      throw new InvalidOperationException(
        $"Groq respondeu com {(int)response.StatusCode}. Confira GROQ_API_KEY e o modelo {_options.Model}.");
    }

    var parsed = await response.Content.ReadFromJsonAsync<GroqChatResponse>(JsonOptions, cancellationToken);
    var content = parsed?.Choices?.FirstOrDefault()?.Message?.Content?.Trim();
    if (string.IsNullOrWhiteSpace(content))
    {
      throw new InvalidOperationException("A Groq não retornou texto na resposta.");
    }

    return new ChatCompletionResult(content, Name, Simulated: false);
  }

  private sealed class GroqChatResponse
  {
    public List<GroqChoice>? Choices { get; set; }
  }

  private sealed class GroqChoice
  {
    public GroqMessage? Message { get; set; }
  }

  private sealed class GroqMessage
  {
    public string? Content { get; set; }
  }
}

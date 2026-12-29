using Microsoft.Extensions.Options;

namespace Assistente.AI;

/// <summary>
/// Tenta o provedor configurado (Groq na nuvem por padrão; Ollama local só se
/// AI__Provider=Ollama e AI__Ollama__Enabled=true). Se ele estiver fora ou
/// falhar, cai pro resumo com os dados reais do banco — como antes.
/// </summary>
public sealed class CompositeChatProvider : IChatProvider
{
  private readonly GroqChatProvider _groq;
  private readonly OllamaChatProvider _ollama;
  private readonly DataGroundedChatProvider _fallback;
  private readonly AiOptions _options;

  public CompositeChatProvider(
    GroqChatProvider groq,
    OllamaChatProvider ollama,
    DataGroundedChatProvider fallback,
    IOptions<AiOptions> options)
  {
    _groq = groq;
    _ollama = ollama;
    _fallback = fallback;
    _options = options.Value;
  }

  private IChatProvider Primary =>
    string.Equals(_options.Provider, "Ollama", StringComparison.OrdinalIgnoreCase) && _options.Ollama.Enabled
      ? _ollama
      : _groq;

  public string Name => Primary.Name;

  public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
  {
    return Primary.IsAvailableAsync(cancellationToken);
  }

  public async Task<ChatCompletionResult> CompleteAsync(
    ChatCompletionRequest request,
    CancellationToken cancellationToken)
  {
    var primary = Primary;
    if (await primary.IsAvailableAsync(cancellationToken))
    {
      try
      {
        return await primary.CompleteAsync(request, cancellationToken);
      }
      catch (Exception exception) when (exception is not OperationCanceledException)
      {
        AgentDebugLog.Write(
          "H5",
          "CompositeChatProvider.CompleteAsync",
          "primary-failed-fallback",
          new { provider = primary.Name, error = exception.GetType().Name });
        var fallback = await _fallback.CompleteAsync(request, cancellationToken);
        return new ChatCompletionResult(
          $"A IA falhou nesta pergunta.\n\n{fallback.Content}",
          fallback.ProviderName,
          Simulated: true);
      }
    }

    return await _fallback.CompleteAsync(request, cancellationToken);
  }
}

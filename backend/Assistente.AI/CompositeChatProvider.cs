namespace Assistente.AI;

public sealed class CompositeChatProvider : IChatProvider
{
  private readonly OllamaChatProvider _ollama;
  private readonly DataGroundedChatProvider _fallback;

  public CompositeChatProvider(OllamaChatProvider ollama, DataGroundedChatProvider fallback)
  {
    _ollama = ollama;
    _fallback = fallback;
  }

  public string Name => "Composite";

  public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
  {
    return Task.FromResult(true);
  }

  public async Task<ChatCompletionResult> CompleteAsync(
    ChatCompletionRequest request,
    CancellationToken cancellationToken)
  {
    var ollamaReachable = await _ollama.IsAvailableAsync(cancellationToken);
    if (ollamaReachable)
    {
      try
      {
        var result = await _ollama.CompleteAsync(request, cancellationToken);
        // #region agent log
        AgentDebugLog.Write("H1", "CompositeChatProvider.CompleteAsync", "used-ollama", new { simulated = result.Simulated });
        // #endregion
        return result;
      }
      catch (Exception exception)
      {
        // #region agent log
        AgentDebugLog.Write(
          "H5",
          "CompositeChatProvider.CompleteAsync",
          "ollama-failed-fallback",
          new { error = exception.GetType().Name, message = exception.Message });
        // #endregion
        var fallback = await _fallback.CompleteAsync(request, cancellationToken);
        return new ChatCompletionResult(
          $"O Ollama está ligado, mas o modelo demorou ou falhou nesta pergunta.\n\n{fallback.Content}",
          fallback.ProviderName,
          Simulated: true);
      }
    }

    return await _fallback.CompleteAsync(request, cancellationToken);
  }
}
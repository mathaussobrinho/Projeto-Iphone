namespace Assistente.AI;

public enum ChatRole
{
  System,
  User,
  Assistant,
}

public sealed record ChatTurn(ChatRole Role, string Content);

public sealed record ChatCompletionRequest(
  IReadOnlyList<ChatTurn> Messages);

public sealed record ChatCompletionResult(
  string Content,
  string ProviderName,
  bool Simulated);

public interface IChatProvider
{
  string Name { get; }

  Task<bool> IsAvailableAsync(CancellationToken cancellationToken);

  Task<ChatCompletionResult> CompleteAsync(
    ChatCompletionRequest request,
    CancellationToken cancellationToken);
}
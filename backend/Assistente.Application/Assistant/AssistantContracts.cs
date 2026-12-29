namespace Assistente.Application.Assistant;

public sealed record AssistantMessageDto(
  string Id,
  string Role,
  string Text,
  string CreatedAt,
  bool Simulated);

public sealed record SendAssistantMessageRequest(string Text, string? ConversationId);

public sealed record SendAssistantMessageResponse(
  string ConversationId,
  AssistantMessageDto UserMessage,
  AssistantMessageDto AssistantMessage,
  bool OllamaAvailable,
  bool Simulated);

public interface IAssistantService
{
  Task<IReadOnlyList<AssistantMessageDto>> ListMessagesAsync(
    string? conversationId,
    CancellationToken cancellationToken);

  Task<SendAssistantMessageResponse> SendAsync(
    SendAssistantMessageRequest request,
    CancellationToken cancellationToken);

  Task<bool> IsOllamaAvailableAsync(CancellationToken cancellationToken);
}
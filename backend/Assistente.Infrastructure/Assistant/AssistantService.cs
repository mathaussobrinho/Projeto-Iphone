using System.Diagnostics;
using Assistente.AI;
using Assistente.Application.Assistant;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Assistant;

public sealed class AssistantService : IAssistantService
{
  private const int HistoryLimit = 16;

  private readonly AppDbContext _db;
  private readonly IChatProvider _chat;
  private readonly AssistantContextBuilder _context;
  private readonly AssistantActionExecutor _actions;

  public AssistantService(
    AppDbContext db,
    IChatProvider chat,
    AssistantContextBuilder context,
    AssistantActionExecutor actions)
  {
    _db = db;
    _chat = chat;
    _context = context;
    _actions = actions;
  }

  public async Task<IReadOnlyList<AssistantMessageDto>> ListMessagesAsync(
    string? conversationId,
    CancellationToken cancellationToken)
  {
    var conversation = await ResolveConversationAsync(conversationId, cancellationToken);
    if (conversation is null)
    {
      return [];
    }

    var messages = await _db.ConversationMessages
      .AsNoTracking()
      .Where(message => message.ConversationId == conversation.Id)
      .OrderBy(message => message.CreatedAt)
      .Take(100)
      .ToListAsync(cancellationToken);

    return messages.Select(Map).ToList();
  }

  public async Task<SendAssistantMessageResponse> SendAsync(
    SendAssistantMessageRequest request,
    CancellationToken cancellationToken)
  {
    if (string.IsNullOrWhiteSpace(request.Text))
    {
      throw new ArgumentException("Informe a mensagem.");
    }

    var requestStopwatch = Stopwatch.StartNew();
    var conversation = await ResolveConversationAsync(request.ConversationId, cancellationToken)
      ?? await CreateConversationAsync(cancellationToken);

    var userEntity = new ConversationMessage
    {
      ConversationId = conversation.Id,
      Role = MessageRole.User,
      Text = request.Text.Trim(),
    };

    _db.ConversationMessages.Add(userEntity);
    await _db.SaveChangesAsync(cancellationToken);

    var systemPrompt = await _context.BuildSystemPromptAsync(cancellationToken);
    var history = await _db.ConversationMessages
      .AsNoTracking()
      .Where(message => message.ConversationId == conversation.Id)
      .OrderByDescending(message => message.CreatedAt)
      .Take(HistoryLimit)
      .ToListAsync(cancellationToken);

    history.Reverse();

    var turns = new List<ChatTurn> { new(ChatRole.System, systemPrompt) };
    foreach (var item in history)
    {
      turns.Add(new ChatTurn(
        item.Role == MessageRole.Assistant ? ChatRole.Assistant : ChatRole.User,
        item.Text));
    }

    var ollamaAvailable = await _chat.IsAvailableAsync(cancellationToken);
    var prepMs = requestStopwatch.ElapsedMilliseconds;
    // #region agent log
    AgentDebugLog.Write(
      "H2",
      "AssistantService.SendAsync",
      "prompt-prepared",
      new
      {
        prepMs,
        historyCount = history.Count,
        turnCount = turns.Count,
        systemPromptChars = systemPrompt.Length,
        totalPromptChars = turns.Sum(turn => turn.Content.Length),
        ollamaAvailable,
      });
    // #endregion
    var generationStopwatch = Stopwatch.StartNew();
    var completion = await _chat.CompleteAsync(new ChatCompletionRequest(turns), cancellationToken);
    generationStopwatch.Stop();
    var applied = await _actions.ApplyAsync(completion.Content, request.Text.Trim(), cancellationToken);
    // #region agent log
    AgentDebugLog.Write(
      "H1",
      "AssistantService.SendAsync",
      "generation-finished",
      new
      {
        generationMs = generationStopwatch.ElapsedMilliseconds,
        totalMs = requestStopwatch.ElapsedMilliseconds,
        provider = completion.ProviderName,
        simulated = completion.Simulated,
        responseChars = completion.Content.Length,
        actionNotes = applied.ExecutionNotes.Count,
      });
    // #endregion

    var assistantEntity = new ConversationMessage
    {
      ConversationId = conversation.Id,
      Role = MessageRole.Assistant,
      Text = applied.VisibleText,
    };

    _db.ConversationMessages.Add(assistantEntity);
    conversation.UpdatedAt = DateTimeOffset.UtcNow;
    await _db.SaveChangesAsync(cancellationToken);

    var userDto = Map(userEntity);
    var assistantDto = new AssistantMessageDto(
      assistantEntity.Id.ToString(),
      "assistant",
      assistantEntity.Text,
      assistantEntity.CreatedAt.ToString("O"),
      completion.Simulated);

    return new SendAssistantMessageResponse(
      conversation.Id.ToString(),
      userDto,
      assistantDto,
      ollamaAvailable,
      completion.Simulated);
  }

  public Task<bool> IsOllamaAvailableAsync(CancellationToken cancellationToken)
  {
    // Nome mantido por compatibilidade com o app publicado; significa
    // "provedor de IA configurado disponível" (Groq por padrão).
    return _chat.IsAvailableAsync(cancellationToken);
  }

  private async Task<Conversation?> ResolveConversationAsync(
    string? conversationId,
    CancellationToken cancellationToken)
  {
    if (Guid.TryParse(conversationId, out var parsed))
    {
      return await _db.Conversations.FirstOrDefaultAsync(
        conversation => conversation.Id == parsed && conversation.UserId == LocalIdentity.UserId,
        cancellationToken);
    }

    return await _db.Conversations
      .Where(conversation => conversation.UserId == LocalIdentity.UserId)
      .OrderByDescending(conversation => conversation.UpdatedAt)
      .FirstOrDefaultAsync(cancellationToken);
  }

  private async Task<Conversation> CreateConversationAsync(CancellationToken cancellationToken)
  {
    var conversation = new Conversation
    {
      UserId = LocalIdentity.UserId,
      Title = "Assistente",
    };

    _db.Conversations.Add(conversation);
    await _db.SaveChangesAsync(cancellationToken);
    return conversation;
  }

  private static AssistantMessageDto Map(ConversationMessage message)
  {
    return new AssistantMessageDto(
      message.Id.ToString(),
      message.Role == MessageRole.Assistant ? "assistant" : "user",
      message.Text,
      message.CreatedAt.ToString("O"),
      Simulated: false);
  }
}
using Assistente.AI;
using Assistente.Application.Assistant;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/conversations")]
public sealed class ConversationsController : ControllerBase
{
  private readonly IAssistantService _assistant;
  private readonly IChatProvider _chat;

  public ConversationsController(IAssistantService assistant, IChatProvider chat)
  {
    _assistant = assistant;
    _chat = chat;
  }

  [HttpGet("messages")]
  public async Task<ActionResult<IReadOnlyList<AssistantMessageDto>>> List(
    [FromQuery] string? conversationId,
    CancellationToken cancellationToken)
  {
    var messages = await _assistant.ListMessagesAsync(conversationId, cancellationToken);
    return Ok(messages);
  }

  [HttpGet("status")]
  public async Task<ActionResult<object>> Status(CancellationToken cancellationToken)
  {
    var ollamaAvailable = await _assistant.IsOllamaAvailableAsync(cancellationToken);
    return Ok(new
    {
      ollamaAvailable,
      provider = ollamaAvailable ? _chat.Name : "Dados",
    });
  }

  [HttpPost("messages")]
  public async Task<ActionResult<SendAssistantMessageResponse>> Send(
    [FromBody] SendAssistantMessageRequest request,
    CancellationToken cancellationToken)
  {
    try
    {
      var response = await _assistant.SendAsync(request, cancellationToken);
      return Ok(response);
    }
    catch (ArgumentException exception)
    {
      return BadRequest(new { error = exception.Message });
    }
  }
}
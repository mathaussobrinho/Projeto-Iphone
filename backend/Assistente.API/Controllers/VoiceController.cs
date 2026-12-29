using Assistente.Application.Voice;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/voice")]
public sealed class VoiceController : ControllerBase
{
    private readonly IVoiceService _voice;

    public VoiceController(IVoiceService voice)
    {
        _voice = voice;
    }

    [HttpGet("status")]
    public async Task<ActionResult<VoiceStatusDto>> Status(CancellationToken cancellationToken)
    {
        return Ok(await _voice.GetStatusAsync(cancellationToken));
    }

    [HttpPost("transcribe")]
    [RequestSizeLimit(20_000_000)]
    public async Task<ActionResult<TranscribeResponse>> Transcribe(
        IFormFile audio,
        CancellationToken cancellationToken)
    {
        if (audio is null || audio.Length == 0)
        {
            return BadRequest(new { error = "Envie um arquivo de áudio." });
        }

        try
        {
            await using var stream = audio.OpenReadStream();
            var result = await _voice.TranscribeAsync(stream, audio.FileName, cancellationToken);
            return Ok(result);
        }
        catch (Exception exception)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { error = exception.Message });
        }
    }

    [HttpPost("speak")]
    public async Task<IActionResult> Speak([FromBody] SpeakRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var bytes = await _voice.SynthesizeAsync(request.Text, cancellationToken);
            return File(bytes, "audio/wav", "assistente.wav");
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
        catch (Exception exception)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { error = exception.Message });
        }
    }
}
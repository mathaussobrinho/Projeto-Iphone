namespace Assistente.Application.Voice;

public sealed record VoiceStatusDto(bool WhisperReady, bool PiperReady, string Message);

public sealed record TranscribeResponse(string Text);

public sealed record SpeakRequest(string Text);

public interface IVoiceService
{
    Task<VoiceStatusDto> GetStatusAsync(CancellationToken cancellationToken);

    Task<TranscribeResponse> TranscribeAsync(Stream audio, string fileName, CancellationToken cancellationToken);

    Task<byte[]> SynthesizeAsync(string text, CancellationToken cancellationToken);
}
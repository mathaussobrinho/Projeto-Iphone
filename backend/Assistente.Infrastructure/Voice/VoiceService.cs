using Assistente.Application.Voice;
using Assistente.Infrastructure;
using Microsoft.Extensions.Options;

namespace Assistente.Infrastructure.Voice;

public sealed class VoiceService : IVoiceService
{
    private readonly VoiceProcessRunner _runner;
    private readonly VoiceOptions _options;

    public VoiceService(VoiceProcessRunner runner, IOptions<VoiceOptions> options)
    {
        _runner = runner;
        _options = options.Value;
    }

    public async Task<VoiceStatusDto> GetStatusAsync(CancellationToken cancellationToken)
    {
        var whisper = await _runner.RunPythonAsync(_options.TranscribeScript, ["--status"], cancellationToken);
        var piper = await _runner.RunPythonAsync(_options.SpeakScript, ["--status"], cancellationToken);
        var whisperReady = whisper.Ok && whisper.StdOut.Contains("ready", StringComparison.OrdinalIgnoreCase);
        var piperReady = piper.Ok && piper.StdOut.Contains("ready", StringComparison.OrdinalIgnoreCase);

        var message = whisperReady && piperReady
            ? "Whisper e Piper prontos no computador."
            : "Instale as dependências de voz com scripts/setup-voice.ps1 no repositório.";

        // #region agent log
        AgentDebugLog.Write(
            "V1",
            "VoiceService.GetStatusAsync",
            "voice-status",
            new
            {
                whisperReady,
                piperReady,
                whisperOk = whisper.Ok,
                piperOk = piper.Ok,
                whisperHead = whisper.StdOut.Length > 80 ? whisper.StdOut[..80] : whisper.StdOut,
            },
            "voice-phase5");
        // #endregion

        return new VoiceStatusDto(whisperReady, piperReady, message);
    }

    public async Task<TranscribeResponse> TranscribeAsync(
        Stream audio,
        string fileName,
        CancellationToken cancellationToken)
    {
        var extension = Path.GetExtension(fileName);
        if (string.IsNullOrWhiteSpace(extension))
        {
            extension = ".m4a";
        }

        var tempDir = Path.Combine(Path.GetTempPath(), "assistente-voice");
        Directory.CreateDirectory(tempDir);
        var tempPath = Path.Combine(tempDir, $"{Guid.NewGuid():N}{extension}");

        await using (var file = File.Create(tempPath))
        {
            await audio.CopyToAsync(file, cancellationToken);
        }

        try
        {
            var result = await _runner.RunPythonAsync(
                _options.TranscribeScript,
                [tempPath],
                cancellationToken);

            // #region agent log
            AgentDebugLog.Write(
                "V3",
                "VoiceService.TranscribeAsync",
                "transcribe-result",
                new { result.Ok, ext = extension, outLen = result.StdOut.Length, errLen = result.StdErr.Length },
                "voice-phase5");
            // #endregion

            if (!result.Ok || string.IsNullOrWhiteSpace(result.StdOut))
            {
                throw new InvalidOperationException(
                    string.IsNullOrWhiteSpace(result.StdErr)
                        ? "Não foi possível transcrever o áudio."
                        : result.StdErr);
            }

            return new TranscribeResponse(result.StdOut);
        }
        finally
        {
            try
            {
                File.Delete(tempPath);
            }
            catch
            {
                // ignore
            }
        }
    }

    public async Task<byte[]> SynthesizeAsync(string text, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            throw new ArgumentException("Informe o texto para sintetizar.");
        }

        var tempDir = Path.Combine(Path.GetTempPath(), "assistente-voice");
        Directory.CreateDirectory(tempDir);
        var outputPath = Path.Combine(tempDir, $"{Guid.NewGuid():N}.wav");

        try
        {
            var result = await _runner.RunPythonAsync(
                _options.SpeakScript,
                ["--text", text, "--output", outputPath],
                cancellationToken);

            if (!result.Ok || !File.Exists(outputPath))
            {
                throw new InvalidOperationException(
                    string.IsNullOrWhiteSpace(result.StdErr)
                        ? "Não foi possível gerar o áudio."
                        : result.StdErr);
            }

            return await File.ReadAllBytesAsync(outputPath, cancellationToken);
        }
        finally
        {
            try
            {
                if (File.Exists(outputPath))
                {
                    File.Delete(outputPath);
                }
            }
            catch
            {
                // ignore
            }
        }
    }
}
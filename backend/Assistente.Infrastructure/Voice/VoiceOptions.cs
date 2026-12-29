namespace Assistente.Infrastructure.Voice;

public sealed class VoiceOptions
{
    public const string SectionName = "Voice";

    public string PythonPath { get; set; } = string.Empty;

    public string RepoRoot { get; set; } = string.Empty;

    public string TranscribeScript { get; set; } = "ai/whisper/transcribe.py";

    public string SpeakScript { get; set; } = "ai/tts/speak.py";

    public int TimeoutSeconds { get; set; } = 180;
}
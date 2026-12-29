namespace Assistente.AI;

public sealed class AiOptions
{
  public const string SectionName = "AI";

  public string Provider { get; set; } = "Ollama";

  public OllamaOptions Ollama { get; set; } = new();
}

public sealed class OllamaOptions
{
  public string BaseUrl { get; set; } = "http://127.0.0.1:11434";

  public string Model { get; set; } = "qwen3.5:4b";

  public int TimeoutSeconds { get; set; } = 120;

  /// <summary>Modelos Qwen3 no Ollama gastam dezenas de segundos em "thinking" quando true.</summary>
  public bool Think { get; set; }

  public string KeepAlive { get; set; } = "30m";
}
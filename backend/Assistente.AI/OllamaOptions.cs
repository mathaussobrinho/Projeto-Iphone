namespace Assistente.AI;

public sealed class AiOptions
{
  public const string SectionName = "AI";

  /// <summary>"Groq" (nuvem, padrão) ou "Ollama" (local, opcional).</summary>
  public string Provider { get; set; } = "Groq";

  public GroqOptions Groq { get; set; } = new();

  public OllamaOptions Ollama { get; set; } = new();
}

public sealed class GroqOptions
{
  public string BaseUrl { get; set; } = "https://api.groq.com/openai/v1";

  /// <summary>Modelo do plano gratuito da Groq; troque por GROQ_MODEL se quiser.</summary>
  public string Model { get; set; } = "llama-3.3-70b-versatile";

  /// <summary>
  /// Preenchida só pela variável de ambiente GROQ_API_KEY (ou AI__Groq__ApiKey)
  /// no servidor. Nunca versionar valor aqui nem no appsettings.
  /// </summary>
  public string? ApiKey { get; set; }

  public int TimeoutSeconds { get; set; } = 60;
}

public sealed class OllamaOptions
{
  /// <summary>Desligado por padrão: a IA padrão agora é a Groq na nuvem.</summary>
  public bool Enabled { get; set; }

  public string BaseUrl { get; set; } = "http://127.0.0.1:11434";

  public string Model { get; set; } = "qwen3.5:4b";

  public int TimeoutSeconds { get; set; } = 120;

  /// <summary>Modelos Qwen3 no Ollama gastam dezenas de segundos em "thinking" quando true.</summary>
  public bool Think { get; set; }

  public string KeepAlive { get; set; } = "30m";
}

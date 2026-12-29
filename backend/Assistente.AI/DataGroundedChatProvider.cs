namespace Assistente.AI;

public sealed class DataGroundedChatProvider : IChatProvider
{
  public string Name => "Dados";

  public Task<bool> IsAvailableAsync(CancellationToken cancellationToken)
  {
    return Task.FromResult(true);
  }

  public Task<ChatCompletionResult> CompleteAsync(
    ChatCompletionRequest request,
    CancellationToken cancellationToken)
  {
    var system = request.Messages.FirstOrDefault(turn => turn.Role == ChatRole.System)?.Content ?? string.Empty;
    var question = request.Messages.LastOrDefault(turn => turn.Role == ChatRole.User)?.Content ?? string.Empty;

    var answer = BuildAnswer(system, question);
    return Task.FromResult(new ChatCompletionResult(answer, Name, Simulated: true));
  }

  private static string BuildAnswer(string systemFacts, string question)
  {
    var lower = question.ToLowerInvariant();
    if (lower.Contains("carro") || lower.Contains("econom") || lower.Contains("meta") || lower.Contains("miss"))
    {
      var lines = ExtractSectionLines(systemFacts, "Metas:");
      if (lines.Count > 0)
      {
        return $"Pelos dados do servidor:\n{string.Join("\n", lines)}\n\nResumo direto do banco, sem texto gerado pelo modelo.";
      }
    }

    if (lower.Contains("saldo") || lower.Contains("finance") || lower.Contains("receita") || lower.Contains("despesa"))
    {
      var financeLine = ExtractFactLine(systemFacts, "Resumo financeiro:");
      if (financeLine is not null)
      {
        return $"Pelos dados do servidor: {financeLine} Ative o Ollama no computador para eu explicar com mais contexto.";
      }
    }

    return "Não consegui usar o modelo de linguagem nesta pergunta. Confira se o app Ollama está aberto no computador. Enquanto isso, só consigo resumir metas e finanças com os dados reais do banco.";
  }

  private static List<string> ExtractSectionLines(string facts, string marker)
  {
    var lines = new List<string>();
    var capture = false;

    foreach (var line in facts.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
    {
      if (line.StartsWith(marker, StringComparison.OrdinalIgnoreCase))
      {
        capture = true;
        continue;
      }

      if (capture)
      {
        if (line.EndsWith(":", StringComparison.Ordinal) && !line.StartsWith("- ", StringComparison.Ordinal))
        {
          break;
        }

        if (line.StartsWith("- ", StringComparison.Ordinal))
        {
          lines.Add(line);
        }
      }
    }

    return lines;
  }

  private static string? ExtractFactLine(string facts, string marker)
  {
    foreach (var line in facts.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
    {
      if (line.Contains(marker, StringComparison.OrdinalIgnoreCase))
      {
        return line;
      }
    }

    return null;
  }
}
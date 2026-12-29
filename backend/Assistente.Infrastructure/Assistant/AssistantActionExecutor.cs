using System.Globalization;
using System.Text.RegularExpressions;
using Assistente.Application.Goals;

namespace Assistente.Infrastructure.Assistant;

public sealed class AssistantActionExecutor
{
  private readonly IGoalsService _goals;

  public AssistantActionExecutor(IGoalsService goals)
  {
    _goals = goals;
  }

  public async Task<AssistantActionApplyResult> ApplyAsync(
    string assistantContent,
    string userMessage,
    CancellationToken cancellationToken)
  {
    var (visible, envelope) = AssistantActionParser.Parse(assistantContent);
    if (envelope?.Actions is null or { Count: 0 })
    {
      var goals = await _goals.ListAsync(cancellationToken);
      envelope = InferActionsFromUserMessage(userMessage, goals);
    }

    if (envelope?.Actions is null or { Count: 0 })
    {
      return new AssistantActionApplyResult(visible, []);
    }

    var notes = new List<string>();
    foreach (var action in envelope.Actions)
    {
      if (!string.Equals(action.Type, "update_goal", StringComparison.OrdinalIgnoreCase))
      {
        notes.Add($"Ação ignorada: tipo “{action.Type}” não suportado.");
        continue;
      }

      var outcome = await TryUpdateGoalAsync(action, cancellationToken);
      notes.Add(outcome);
    }

    // #region agent log
    AgentDebugLog.Write(
      "G1",
      "AssistantActionExecutor.ApplyAsync",
      "actions-applied",
      new { actionCount = envelope.Actions.Count, noteCount = notes.Count },
      "goals-actions");
    // #endregion

    var finalText = visible;
    if (notes.Count > 0)
    {
      finalText = $"{visible}\n\n{string.Join("\n", notes)}".Trim();
    }

    return new AssistantActionApplyResult(finalText, notes);
  }

  private static AssistantActionsEnvelope? InferActionsFromUserMessage(
    string userMessage,
    IReadOnlyList<GoalDto> goals)
  {
    if (string.IsNullOrWhiteSpace(userMessage) || goals.Count == 0)
    {
      return null;
    }

    var deposit = TryInferDepositAction(userMessage, goals);
    if (deposit is not null)
    {
      return deposit;
    }

    if (!Regex.IsMatch(
          userMessage,
          @"\b(mudar|alterar|atualizar|colocar|ajustar|trocar|definir)\b",
          RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)
        && !Regex.IsMatch(userMessage, @"\b(meta|alvo|objetivo)\b", RegexOptions.IgnoreCase))
    {
      return null;
    }

    var targetMatch = Regex.Match(
      userMessage,
      @"(?:de\s+)?\d+[,.]?\d*\s*(?:para|pra)\s*(?<new>\d+[,.]?\d*)",
      RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    if (!targetMatch.Success)
    {
      targetMatch = Regex.Match(
        userMessage,
        @"(?:alvo|meta|objetivo).{0,40}?(?:para|em)\s*(?<new>\d+[,.]?\d*)",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    }

    if (!targetMatch.Success)
    {
      return null;
    }

    var newValueText = targetMatch.Groups["new"].Value.Replace(',', '.');
    if (!decimal.TryParse(newValueText, NumberStyles.Number, CultureInfo.InvariantCulture, out var targetValue))
    {
      return null;
    }

    var goal = FindGoalInMessage(userMessage, goals);
    if (goal is null)
    {
      return null;
    }

    return new AssistantActionsEnvelope
    {
      Actions =
      [
        new AssistantActionItem
        {
          Type = "update_goal",
          GoalId = goal.Id,
          TargetValue = targetValue,
        },
      ],
    };
  }

  private static AssistantActionsEnvelope? TryInferDepositAction(
    string userMessage,
    IReadOnlyList<GoalDto> goals)
  {
    if (!Regex.IsMatch(
          userMessage,
          @"\b(depositei|deposito|depósito|depositar|somei|transferi|coloquei|guardei|poupei|apliquei)\b",
          RegexOptions.IgnoreCase | RegexOptions.CultureInvariant))
    {
      return null;
    }

    var amountMatch = Regex.Match(
      userMessage,
      @"(?:depositei|deposito|depósito|depositar|somei|transferi|coloquei|guardei|poupei|apliquei)\b[^0-9R$]*(?:(?:R\$\s*)?(?<num>\d{1,3}(?:\.\d{3})*(?:,\d+)?|\d+(?:[.,]\d+)?))|(?<num2>\d{1,3}(?:\.\d{3})*(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(?:reais|real|R\$)?[^.]*?(?:depositei|deposito|depósito)",
      RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    var raw = amountMatch.Groups["num"].Success
      ? amountMatch.Groups["num"].Value
      : amountMatch.Groups["num2"].Success
        ? amountMatch.Groups["num2"].Value
        : null;

    if (raw is null || !TryParseMoney(raw, out var depositAmount) || depositAmount <= 0)
    {
      return null;
    }

    var goal = FindGoalInMessage(userMessage, goals);
    if (goal is null)
    {
      return null;
    }

    return new AssistantActionsEnvelope
    {
      Actions =
      [
        new AssistantActionItem
        {
          Type = "update_goal",
          GoalId = goal.Id,
          AddToCurrentValue = depositAmount,
        },
      ],
    };
  }

  private static bool TryParseMoney(string raw, out decimal value)
  {
    value = 0;
    var text = raw.Trim().Replace(" ", string.Empty);
    if (text.Contains(',', StringComparison.Ordinal) && text.Contains('.', StringComparison.Ordinal))
    {
      text = text.Replace(".", string.Empty).Replace(',', '.');
    }
    else
    {
      text = text.Replace(',', '.');
    }

    return decimal.TryParse(text, NumberStyles.Number, CultureInfo.InvariantCulture, out value);
  }

  private static GoalDto? FindGoalInMessage(string userMessage, IReadOnlyList<GoalDto> goals)
  {
    var normalized = userMessage.ToLowerInvariant();
    GoalDto? best = null;
    var bestScore = 0;

    foreach (var goal in goals)
    {
      var name = goal.Name.ToLowerInvariant();
      if (normalized.Contains(name, StringComparison.Ordinal))
      {
        return goal;
      }

      foreach (var token in name.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
      {
        if (token.Length < 4)
        {
          continue;
        }

        if (normalized.Contains(token, StringComparison.Ordinal) && token.Length > bestScore)
        {
          best = goal;
          bestScore = token.Length;
        }
      }
    }

    return best ?? goals.FirstOrDefault();
  }

  private async Task<string> TryUpdateGoalAsync(
    AssistantActionItem action,
    CancellationToken cancellationToken)
  {
    var goals = await _goals.ListAsync(cancellationToken);
    GoalDto? goal = null;

    if (Guid.TryParse(action.GoalId, out var id))
    {
      goal = goals.FirstOrDefault(item => item.Id == id.ToString());
    }

    if (goal is null && !string.IsNullOrWhiteSpace(action.GoalName))
    {
      var needle = action.GoalName.Trim();
      goal = goals.FirstOrDefault(item =>
        item.Name.Contains(needle, StringComparison.OrdinalIgnoreCase));
    }

    if (goal is null)
    {
      return "Não achei a meta para atualizar. Use o id ou o nome exato do contexto.";
    }

    if (!action.TargetValue.HasValue
        && !action.CurrentValue.HasValue
        && !action.AddToCurrentValue.HasValue
        && string.IsNullOrWhiteSpace(action.Name)
        && string.IsNullOrWhiteSpace(action.Description)
        && string.IsNullOrWhiteSpace(action.EndDate)
        && string.IsNullOrWhiteSpace(action.StartDate))
    {
      return $"Nada para alterar na meta “{goal.Name}”.";
    }

    var newCurrent = goal.CurrentValue;
    if (action.AddToCurrentValue.HasValue)
    {
      newCurrent = goal.CurrentValue + action.AddToCurrentValue.Value;
    }
    else if (action.CurrentValue.HasValue)
    {
      newCurrent = action.CurrentValue.Value;
    }

    var request = new GoalUpsertRequest(
      Name: string.IsNullOrWhiteSpace(action.Name) ? goal.Name : action.Name.Trim(),
      Description: string.IsNullOrWhiteSpace(action.Description) ? goal.Description : action.Description.Trim(),
      Category: goal.Category,
      Unit: goal.Unit,
      TargetValue: action.TargetValue ?? goal.TargetValue,
      CurrentValue: newCurrent,
      StartDate: string.IsNullOrWhiteSpace(action.StartDate) ? goal.StartDate : action.StartDate.Trim(),
      EndDate: string.IsNullOrWhiteSpace(action.EndDate) ? goal.EndDate : action.EndDate.Trim(),
      CoverUri: goal.CoverUri);

    try
    {
      var updated = await _goals.UpdateAsync(Guid.Parse(goal.Id), request, cancellationToken);
      if (updated is null)
      {
        return $"Não foi possível salvar a meta “{goal.Name}”.";
      }

      var culture = CultureInfo.GetCultureInfo("pt-BR");
      if (action.AddToCurrentValue.HasValue || action.CurrentValue.HasValue)
      {
        var current = updated.Unit == "BRL"
          ? updated.CurrentValue.ToString("C", culture)
          : $"{updated.CurrentValue.ToString(culture)} {updated.Unit}";
        if (action.AddToCurrentValue.HasValue)
        {
          var added = updated.Unit == "BRL"
            ? action.AddToCurrentValue.Value.ToString("C", culture)
            : $"{action.AddToCurrentValue.Value.ToString(culture)} {updated.Unit}";
          return $"Depósito registrado: +{added} na meta “{updated.Name}”. Total acumulado: {current}.";
        }

        return $"Progresso atualizado: meta “{updated.Name}” em {current}.";
      }

      var target = updated.Unit == "BRL"
        ? updated.TargetValue.ToString("C", culture)
        : $"{updated.TargetValue.ToString(culture)} {updated.Unit}";
      return $"Meta atualizada no banco: “{updated.Name}” agora tem alvo {target}.";
    }
    catch (Exception exception)
    {
      return $"Erro ao salvar “{goal.Name}”: {exception.Message}";
    }
  }
}
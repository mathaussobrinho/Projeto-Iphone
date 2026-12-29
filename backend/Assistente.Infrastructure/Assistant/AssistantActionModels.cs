using System.Text.Json.Serialization;

namespace Assistente.Infrastructure.Assistant;

public sealed class AssistantActionsEnvelope
{
  [JsonPropertyName("actions")]
  public List<AssistantActionItem>? Actions { get; set; }
}

public sealed class AssistantActionItem
{
  [JsonPropertyName("type")]
  public string Type { get; set; } = "";

  [JsonPropertyName("goalId")]
  public string? GoalId { get; set; }

  [JsonPropertyName("goalName")]
  public string? GoalName { get; set; }

  [JsonPropertyName("targetValue")]
  public decimal? TargetValue { get; set; }

  [JsonPropertyName("currentValue")]
  public decimal? CurrentValue { get; set; }

  /// <summary>Someia ao progresso atual (ex.: depósito de 1000 em meta com 20.000).</summary>
  [JsonPropertyName("addToCurrentValue")]
  public decimal? AddToCurrentValue { get; set; }

  [JsonPropertyName("name")]
  public string? Name { get; set; }

  [JsonPropertyName("description")]
  public string? Description { get; set; }

  [JsonPropertyName("endDate")]
  public string? EndDate { get; set; }

  [JsonPropertyName("startDate")]
  public string? StartDate { get; set; }
}

public sealed record AssistantActionApplyResult(string VisibleText, IReadOnlyList<string> ExecutionNotes);
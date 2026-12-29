using System.Text.Json;

namespace Assistente.Infrastructure.Assistant;

public static class AssistantActionParser
{
  private static readonly JsonSerializerOptions JsonOptions = new()
  {
    PropertyNameCaseInsensitive = true,
  };

  private const string ActionsMarker = "@@ACTIONS@@";

  public static (string VisibleText, AssistantActionsEnvelope? Envelope) Parse(string content)
  {
    if (string.IsNullOrWhiteSpace(content))
    {
      return (content, null);
    }

    var markerIndex = content.IndexOf(ActionsMarker, StringComparison.Ordinal);
    if (markerIndex < 0)
    {
      return (content.Trim(), null);
    }

    var jsonStart = markerIndex + ActionsMarker.Length;
    var json = ExtractJsonObject(content, jsonStart);
    if (json is null)
    {
      return (content.Trim(), null);
    }

    var blockEnd = jsonStart + json.Length;
    blockEnd = SkipEndMarkers(content, blockEnd);

    var visible = (content[..markerIndex] + content[blockEnd..]).Trim();
    AssistantActionsEnvelope? envelope = null;

    try
    {
      envelope = JsonSerializer.Deserialize<AssistantActionsEnvelope>(json, JsonOptions);
    }
    catch
    {
      envelope = null;
    }

    visible = StripOrphanEndMarkers(visible);
    return (visible, envelope);
  }

  private static string StripOrphanEndMarkers(string visible)
  {
    return visible
      .Replace("@@END@@", "", StringComparison.Ordinal)
      .Replace("END@@", "", StringComparison.Ordinal)
      .Trim();
  }

  private static int SkipEndMarkers(string content, int index)
  {
    while (index < content.Length && char.IsWhiteSpace(content[index]))
    {
      index++;
    }

    foreach (var end in new[] { "@@END@@", "@END@@" })
    {
      if (content.AsSpan(index).StartsWith(end, StringComparison.Ordinal))
      {
        return index + end.Length;
      }
    }

    while (index < content.Length && (content[index] == '}' || content[index] == '@'))
    {
      index++;
    }

    return index;
  }

  private static string? ExtractJsonObject(string content, int start)
  {
    while (start < content.Length && char.IsWhiteSpace(content[start]))
    {
      start++;
    }

    if (start >= content.Length || content[start] != '{')
    {
      return null;
    }

    var depth = 0;
    for (var i = start; i < content.Length; i++)
    {
      switch (content[i])
      {
        case '{':
          depth++;
          break;
        case '}':
          depth--;
          if (depth == 0)
          {
            return content[start..(i + 1)];
          }

          break;
      }
    }

    return null;
  }
}
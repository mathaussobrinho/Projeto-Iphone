using System.Text.Json;

namespace Assistente.Infrastructure.Integrations;

internal static class AgentDebugLog
{
    private const string LogPath =
        @"c:\Users\Mathaus\Documents\Projetos\App Iphone\.cursor\debug-09a7c8.log";

    public static void Write(string location, string message, object data, string hypothesisId)
    {
        try
        {
            var line = JsonSerializer.Serialize(new
            {
                sessionId = "09a7c8",
                location,
                message,
                data,
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                hypothesisId,
            });
            File.AppendAllText(LogPath, line + Environment.NewLine);
        }
        catch
        {
            // ignore
        }
    }
}
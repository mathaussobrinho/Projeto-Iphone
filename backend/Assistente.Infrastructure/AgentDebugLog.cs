using System.Text.Json;

namespace Assistente.Infrastructure;

internal static class AgentDebugLog
{
    private const string LogPath = @"c:\Users\Mathaus\Documents\Projetos\App Iphone\.cursor\debug-09a7c8.log";

    public static void Write(string hypothesisId, string location, string message, object? data = null, string runId = "pre-fix")
    {
        try
        {
            var payload = new
            {
                sessionId = "09a7c8",
                hypothesisId,
                location,
                message,
                data,
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                runId,
            };
            File.AppendAllText(LogPath, JsonSerializer.Serialize(payload) + Environment.NewLine);
        }
        catch
        {
            // ignore debug logging failures
        }
    }
}
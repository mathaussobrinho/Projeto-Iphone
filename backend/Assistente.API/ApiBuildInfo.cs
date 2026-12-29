using System.Reflection;

namespace Assistente.API;

public static class ApiBuildInfo
{
    public const string SyncVersion = Assistente.Application.Wellness.StravaSyncMetadata.ApiBuild;

    public static string BuiltAtUtc =>
        File.GetLastWriteTimeUtc(Assembly.GetExecutingAssembly().Location).ToString("o");
}
namespace Assistente.API.Security;

public sealed class ExternalAccessOptions
{
    public const string SectionName = "ExternalAccess";

    public string? ApiKey { get; set; }

    public bool IsEnabled => !string.IsNullOrWhiteSpace(ApiKey);
}
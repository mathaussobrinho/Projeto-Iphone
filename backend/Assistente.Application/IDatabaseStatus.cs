namespace Assistente.Application;

public interface IDatabaseStatus
{
    Task<bool> CanConnectAsync(CancellationToken cancellationToken);
}

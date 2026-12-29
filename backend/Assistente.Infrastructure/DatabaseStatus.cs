using Assistente.Application;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure;

public sealed class DatabaseStatus : IDatabaseStatus
{
    private readonly AppDbContext _db;

    public DatabaseStatus(AppDbContext db)
    {
        _db = db;
    }

    public Task<bool> CanConnectAsync(CancellationToken cancellationToken)
    {
        return _db.Database.CanConnectAsync(cancellationToken);
    }
}

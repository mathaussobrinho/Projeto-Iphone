using Assistente.API;
using Assistente.API.Security;
using Assistente.Infrastructure;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseUrls("http://0.0.0.0:5080");

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
});
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database");
builder.Services.Configure<ExternalAccessOptions>(
    builder.Configuration.GetSection(ExternalAccessOptions.SectionName));

var app = builder.Build();

app.MapOpenApi("/openapi.json");

app.UseCors();

app.UseMiddleware<ApiKeyAuthenticationMiddleware>();

app.UseExceptionHandler(handler =>
{
    handler.Run(async context =>
    {
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(new { error = "Não foi possível concluir a operação." });
    });
});

app.MapHealthChecks("/health", new HealthCheckOptions
{
    ResponseWriter = async (context, report) =>
    {
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new
        {
            status = report.Status == HealthStatus.Healthy ? "ok" : "degraded",
            database = report.Entries.TryGetValue("database", out var entry)
                ? entry.Status.ToString().ToLowerInvariant()
                : "unknown",
            apiBuild = ApiBuildInfo.SyncVersion,
            builtAtUtc = ApiBuildInfo.BuiltAtUtc,
        });
    },
});

app.MapControllers();

try
{
    await DatabaseInitializer.PrepareAsync(app.Services, CancellationToken.None);
}
catch (Exception exception)
{
    app.Logger.LogError(exception, "Não foi possível preparar o banco. A API sobe mesmo assim para o /health informar o problema.");
}

app.Run();

public sealed class DatabaseHealthCheck : IHealthCheck
{
    private readonly Assistente.Application.IDatabaseStatus _database;

    public DatabaseHealthCheck(Assistente.Application.IDatabaseStatus database)
    {
        _database = database;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        var connected = await _database.CanConnectAsync(cancellationToken);
        return connected
            ? HealthCheckResult.Healthy("PostgreSQL acessível.")
            : HealthCheckResult.Unhealthy("PostgreSQL indisponível.");
    }
}

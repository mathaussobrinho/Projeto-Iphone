using Assistente.AI;
using Assistente.Application;
using Assistente.Application.Assistant;
using Assistente.Application.Goals;
using Assistente.Application.Integrations;
using Assistente.Application.Monitoring;
using Assistente.Application.Voice;
using Assistente.Application.Wellness;
using Assistente.Infrastructure.Assistant;
using Assistente.Infrastructure.Voice;
using Assistente.Infrastructure.Finance;
using Assistente.Infrastructure.Goals;
using Assistente.Infrastructure.Integrations;
using Assistente.Infrastructure.Monitoring;
using Assistente.Infrastructure.Wellness;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Assistente.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddAssistenteAi(configuration);
        services.Configure<VoiceOptions>(configuration.GetSection(VoiceOptions.SectionName));
        services.AddSingleton<VoiceProcessRunner>();
        services.AddScoped<IVoiceService, VoiceService>();
        var connectionString = configuration.GetConnectionString("Database");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "Defina ConnectionStrings:Database com o PostgreSQL local. Exemplo: Host=127.0.0.1;Port=5432;Database=assistente;Username=postgres;Password=...");
        }

        services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
        services.AddScoped<IDatabaseStatus, DatabaseStatus>();
        services.AddScoped<IGoalsService, GoalsService>();
        services.AddScoped<IFinanceService, FinanceService>();
        services.AddScoped<IHealthService, HealthService>();
        services.AddScoped<IRoutineService, RoutineService>();
        services.Configure<StravaIntegrationOptions>(configuration.GetSection(StravaIntegrationOptions.SectionName));
        services.AddHttpClient<StravaOAuthClient>();
        services.AddScoped<IIntegrationService, IntegrationService>();
        services.AddScoped<IMonitoringService, MonitoringService>();
        services.AddScoped<AssistantContextBuilder>();
        services.AddScoped<AssistantActionExecutor>();
        services.AddScoped<IAssistantService, AssistantService>();
        return services;
    }
}

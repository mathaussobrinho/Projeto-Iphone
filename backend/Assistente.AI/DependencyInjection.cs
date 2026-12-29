using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Assistente.AI;

public static class DependencyInjection
{
  public static IServiceCollection AddAssistenteAi(this IServiceCollection services, IConfiguration configuration)
  {
    services.Configure<AiOptions>(configuration.GetSection(AiOptions.SectionName));
    services.AddHttpClient<OllamaChatProvider>();
    services.AddScoped<DataGroundedChatProvider>();
    services.AddScoped<CompositeChatProvider>();
    services.AddScoped<IChatProvider>(provider => provider.GetRequiredService<CompositeChatProvider>());
    return services;
  }
}
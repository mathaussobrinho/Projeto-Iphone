using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Assistente.AI;

public static class DependencyInjection
{
  public static IServiceCollection AddAssistenteAi(this IServiceCollection services, IConfiguration configuration)
  {
    services.Configure<AiOptions>(configuration.GetSection(AiOptions.SectionName));
    services.PostConfigure<AiOptions>(options =>
    {
      // A chave e o modelo vêm do ambiente do servidor (VPS), nunca do repo.
      var apiKey = Environment.GetEnvironmentVariable("GROQ_API_KEY");
      if (!string.IsNullOrWhiteSpace(apiKey))
      {
        options.Groq.ApiKey = apiKey;
      }

      var model = Environment.GetEnvironmentVariable("GROQ_MODEL");
      if (!string.IsNullOrWhiteSpace(model))
      {
        options.Groq.Model = model;
      }
    });
    services.AddHttpClient<GroqChatProvider>();
    services.AddHttpClient<OllamaChatProvider>();
    services.AddScoped<DataGroundedChatProvider>();
    services.AddScoped<CompositeChatProvider>();
    services.AddScoped<IChatProvider>(provider => provider.GetRequiredService<CompositeChatProvider>());
    return services;
  }
}

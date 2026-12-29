using System.Globalization;
using System.Text;
using Assistente.Application.Goals;
using Assistente.Application.Monitoring;
using Assistente.Application.Wellness;

namespace Assistente.Infrastructure.Assistant;

public sealed class AssistantContextBuilder
{
  private readonly IGoalsService _goals;
  private readonly IFinanceService _finance;
  private readonly IHealthService _health;
  private readonly IRoutineService _routine;
  private readonly IMonitoringService _monitoring;

  public AssistantContextBuilder(
    IGoalsService goals,
    IFinanceService finance,
    IHealthService health,
    IRoutineService routine,
    IMonitoringService monitoring)
  {
    _goals = goals;
    _finance = finance;
    _health = health;
    _routine = routine;
    _monitoring = monitoring;
  }

  public async Task<string> BuildSystemPromptAsync(CancellationToken cancellationToken)
  {
    var goals = await _goals.ListAsync(cancellationToken);
    var summary = await _finance.GetSummaryAsync(cancellationToken);
    var health = await _health.GetSummaryAsync(cancellationToken);
    var routine = await _routine.ListHabitsAsync(cancellationToken);
    var monitoring = await _monitoring.GetSummaryAsync(cancellationToken);
    var culture = CultureInfo.GetCultureInfo("pt-BR");
    var builder = new StringBuilder();

    builder.AppendLine("Você é o assistente pessoal do usuário. Responda em português do Brasil, de forma clara e objetiva.");
    builder.AppendLine("Regra absoluta: nunca invente valores numéricos. Use somente os fatos abaixo.");
    builder.AppendLine();
    builder.AppendLine("Alteração de dados:");
    builder.AppendLine(
      "- Você só pode afirmar que alterou uma meta se incluir um bloco de ações no fim da resposta.");
    builder.AppendLine(
      "- Formato exato no fim da resposta: @@ACTIONS@@{\"actions\":[{\"type\":\"update_goal\",\"goalId\":\"...\",\"targetValue\":50}]}@@END@@");
    builder.AppendLine("  (sem espaços dentro das tags; uma chave } antes de @@END@@; não use @END@@ sozinho).");
    builder.AppendLine(
      "- Campos opcionais em update_goal: currentValue (valor total), addToCurrentValue (soma ao progresso), name, description, startDate, endDate. Use goalId do contexto.");
    builder.AppendLine(
      "- Se o usuário disser que depositou/guardou um valor (ex.: “depositei 1000”), use addToCurrentValue com esse valor — não substitua o total por 1000.");
    builder.AppendLine(
      "- Se o usuário pedir mudança e você não enviar @@ACTIONS@@, diga que ainda não conseguiu gravar no banco.");
    builder.AppendLine();
    builder.AppendLine("Metas (goalId entre colchetes):");

    if (goals.Count == 0)
    {
      builder.AppendLine("- Nenhuma meta cadastrada.");
    }
    else
    {
      foreach (var goal in goals)
      {
        var current = goal.Unit == "BRL"
          ? goal.CurrentValue.ToString("C", culture)
          : $"{goal.CurrentValue} {goal.Unit}";
        var target = goal.Unit == "BRL"
          ? goal.TargetValue.ToString("C", culture)
          : $"{goal.TargetValue} {goal.Unit}";

        builder.AppendLine(
          $"- [{goal.Id}] {goal.Name}: {current} de {target}, status {goal.Status}, faltam {goal.RemainingValue}, prazo {goal.EndDate}.");
      }
    }

    builder.AppendLine();
    builder.AppendLine(
      $"Resumo financeiro: saldo {summary.Balance.ToString("C", culture)}, receitas do mês {summary.IncomeMonth.ToString("C", culture)}, despesas fixas do mês {summary.ExpenseMonth.ToString("C", culture)}, guardado no mês {summary.SavedMonth.ToString("C", culture)}, sobra do mês {summary.RemainingMonth.ToString("C", culture)}, a receber no mês {summary.ReceivableMonth.ToString("C", culture)}.");

    builder.AppendLine();
  builder.AppendLine(
      $"Saúde: {health.WorkoutsThisWeek}/{health.WeeklyTarget} treinos nesta semana; dias sem treinar: {health.DaysSinceLastWorkout}; último treino: {health.LastActivityDate ?? "nenhum"}.");

    builder.AppendLine("Hábitos:");
    if (routine.Count == 0)
    {
      builder.AppendLine("- Nenhum hábito cadastrado.");
    }
    else
    {
      foreach (var habit in routine)
      {
        builder.AppendLine(
          $"- {habit.Name}: {habit.WeeklyDone}/{habit.WeeklyTarget} na semana, hoje {(habit.CompletedToday ? "ok" : "pendente")}, sequência {habit.StreakDays} dia(s).");
      }
    }

    builder.AppendLine();
    builder.AppendLine($"Monitoramento: {monitoring.Digest}");

    return builder.ToString();
  }
}
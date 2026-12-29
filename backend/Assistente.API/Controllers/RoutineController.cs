using Assistente.Application.Wellness;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/routine")]
public sealed class RoutineController : ControllerBase
{
    private readonly IRoutineService _routine;

    public RoutineController(IRoutineService routine)
    {
        _routine = routine;
    }

    [HttpGet("today")]
    public async Task<ActionResult<RoutineTodayDto>> Today(CancellationToken cancellationToken)
    {
        return Ok(await _routine.GetTodayAsync(cancellationToken));
    }

    [HttpGet("habits")]
    public async Task<ActionResult<IReadOnlyList<HabitDto>>> Habits(CancellationToken cancellationToken)
    {
        return Ok(await _routine.ListHabitsAsync(cancellationToken));
    }

    [HttpPost("habits/{id:guid}/toggle-today")]
    public async Task<ActionResult<HabitDto>> ToggleToday(Guid id, CancellationToken cancellationToken)
    {
        var habit = await _routine.ToggleTodayAsync(id, cancellationToken);
        return habit is null ? NotFound() : Ok(habit);
    }

    [HttpGet("daily-workouts")]
    public async Task<ActionResult<IReadOnlyList<DailyWorkoutSlotDto>>> DailyWorkouts(
        CancellationToken cancellationToken)
    {
        return Ok(await _routine.ListDailyWorkoutsAsync(cancellationToken));
    }

    [HttpPost("workouts/log")]
    public async Task<ActionResult<DailyWorkoutSlotDto>> LogWorkout(
        [FromBody] LogWorkoutRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _routine.LogWorkoutAsync(request, cancellationToken);
        return result is null ? BadRequest(new { error = "Não foi possível registrar. Para corrida/trilha informe a distância em km." }) : Ok(result);
    }

    [HttpDelete("workouts/today/{workoutType}")]
    public async Task<ActionResult<DailyWorkoutSlotDto>> ClearWorkoutToday(
        string workoutType,
        CancellationToken cancellationToken)
    {
        var result = await _routine.ClearWorkoutTodayAsync(workoutType, cancellationToken);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("workout-menu")]
    public async Task<ActionResult<IReadOnlyList<WorkoutMenuOptionDto>>> WorkoutMenu(
        CancellationToken cancellationToken)
    {
        return Ok(await _routine.ListWorkoutMenuOptionsAsync(cancellationToken));
    }

    [HttpPut("workout-menu")]
    public async Task<ActionResult<IReadOnlyList<WorkoutMenuOptionDto>>> UpdateWorkoutMenu(
        [FromBody] UpdateWorkoutMenuRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _routine.UpdateWorkoutMenuAsync(request, cancellationToken));
    }
}
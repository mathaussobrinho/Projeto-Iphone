using Assistente.Application.Goals;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/goals")]
public sealed class GoalsController : ControllerBase
{
    private readonly IGoalsService _goals;

    public GoalsController(IGoalsService goals)
    {
        _goals = goals;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<GoalDto>>> List(CancellationToken cancellationToken)
    {
        var items = await _goals.ListAsync(cancellationToken);
        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<GoalDto>> Get(Guid id, CancellationToken cancellationToken)
    {
        var item = await _goals.GetAsync(id, cancellationToken);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<GoalDto>> Create(
        [FromBody] GoalUpsertRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var created = await _goals.CreateAsync(request, cancellationToken);
            return CreatedAtAction(nameof(Get), new { id = Guid.Parse(created.Id) }, created);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<GoalDto>> Update(
        Guid id,
        [FromBody] GoalUpsertRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var updated = await _goals.UpdateAsync(id, request, cancellationToken);
            return updated is null ? NotFound() : Ok(updated);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await _goals.DeleteAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }
}
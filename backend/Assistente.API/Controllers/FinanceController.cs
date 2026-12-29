using Assistente.Application.Finance;
using Assistente.Application.Goals;
using Microsoft.AspNetCore.Mvc;

namespace Assistente.API.Controllers;

[ApiController]
[Route("api/finance")]
public sealed class FinanceController : ControllerBase
{
    private readonly IFinanceService _finance;

    public FinanceController(IFinanceService finance)
    {
        _finance = finance;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<FinanceSummaryDto>> Summary(CancellationToken cancellationToken)
    {
        var summary = await _finance.GetSummaryAsync(cancellationToken);
        return Ok(summary);
    }

    [HttpGet("transactions")]
    public async Task<ActionResult<IReadOnlyList<FinanceTransactionDto>>> Transactions(
        CancellationToken cancellationToken)
    {
        var items = await _finance.ListTransactionsAsync(cancellationToken);
        return Ok(items);
    }

    [HttpPatch("summary")]
    public async Task<ActionResult<FinanceSummaryDto>> UpdateSummary(
        [FromBody] UpdateFinanceSummaryRequest request,
        CancellationToken cancellationToken)
    {
        var summary = await _finance.UpdateSummaryAsync(request, cancellationToken);
        return summary is null ? NotFound() : Ok(summary);
    }

    [HttpGet("fixed-expenses")]
    public async Task<ActionResult<IReadOnlyList<FixedExpenseDto>>> FixedExpenses(
        CancellationToken cancellationToken)
    {
        var items = await _finance.ListFixedExpensesAsync(cancellationToken);
        return Ok(items);
    }

    [HttpPost("fixed-expenses")]
    public async Task<ActionResult<FixedExpenseDto>> CreateFixedExpense(
        [FromBody] CreateFixedExpenseRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var item = await _finance.CreateFixedExpenseAsync(request, cancellationToken);
            return Ok(item);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }

    [HttpPatch("fixed-expenses/{id:guid}")]
    public async Task<ActionResult<FixedExpenseDto>> UpdateFixedExpense(
        Guid id,
        [FromBody] UpdateFixedExpenseRequest request,
        CancellationToken cancellationToken)
    {
        var item = await _finance.UpdateFixedExpenseAsync(id, request, cancellationToken);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpDelete("fixed-expenses/{id:guid}")]
    public async Task<IActionResult> DeleteFixedExpense(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await _finance.DeleteFixedExpenseAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }

    [HttpGet("receivables")]
    public async Task<ActionResult<IReadOnlyList<ReceivableDto>>> Receivables(CancellationToken cancellationToken)
    {
        var items = await _finance.ListReceivablesAsync(cancellationToken);
        return Ok(items);
    }

    [HttpPost("receivables")]
    public async Task<ActionResult<ReceivableDto>> CreateReceivable(
        [FromBody] UpsertReceivableRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var item = await _finance.CreateReceivableAsync(request, cancellationToken);
            return Ok(item);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }

    [HttpPut("receivables/{id:guid}")]
    public async Task<ActionResult<ReceivableDto>> UpdateReceivable(
        Guid id,
        [FromBody] UpsertReceivableRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var item = await _finance.UpdateReceivableAsync(id, request, cancellationToken);
            return item is null ? NotFound() : Ok(item);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }

    [HttpDelete("receivables/{id:guid}")]
    public async Task<IActionResult> DeleteReceivable(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await _finance.DeleteReceivableAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }

    [HttpPost("receivables/{id:guid}/register-payment")]
    public async Task<ActionResult<ReceivableDto>> RegisterReceivablePayment(
        Guid id,
        CancellationToken cancellationToken)
    {
        try
        {
            var item = await _finance.RegisterReceivablePaymentAsync(id, cancellationToken);
            return item is null ? NotFound() : Ok(item);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { error = exception.Message });
        }
    }
}
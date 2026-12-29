using Assistente.Application.Finance;
using Assistente.Application.Goals;
using Assistente.Domain;
using Microsoft.EntityFrameworkCore;

namespace Assistente.Infrastructure.Finance;

public sealed partial class FinanceService : IFinanceService
{
    private static readonly string[] DefaultFixedExpenseTitles =
    [
        "Aluguel",
        "Condomínio",
        "Internet",
        "Energia",
        "Água",
        "Celular",
        "Transporte",
        "Streaming",
        "Plano de saúde",
        "Academia",
    ];

    private readonly AppDbContext _db;

    public FinanceService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<FinanceSummaryDto> GetSummaryAsync(CancellationToken cancellationToken)
    {
        await EnsureFinanceBasicsAsync(cancellationToken);
        return await BuildSummaryAsync(cancellationToken);
    }

    public async Task<FinanceSummaryDto?> UpdateSummaryAsync(
        UpdateFinanceSummaryRequest request,
        CancellationToken cancellationToken)
    {
        await EnsureFinanceBasicsAsync(cancellationToken);
        var userId = LocalIdentity.UserId;
        var today = GoalMetricsCalculator.TodayInSaoPaulo();

        if (request.Balance.HasValue)
        {
            var account = await _db.FinancialAccounts
                .Where(item => item.UserId == userId)
                .OrderBy(item => item.CreatedAt)
                .FirstAsync(cancellationToken);

            var transactions = await _db.FinancialTransactions
                .Where(transaction => transaction.UserId == userId)
                .ToListAsync(cancellationToken);

            var net = transactions.Sum(Net);
            account.OpeningBalance = decimal.Round(request.Balance.Value - net, 2, MidpointRounding.AwayFromZero);
        }

        if (request.IncomeMonth.HasValue || request.SavedMonth.HasValue)
        {
            var snapshot = await _db.FinanceMonthSnapshots
                .FirstOrDefaultAsync(
                    item => item.UserId == userId && item.Year == today.Year && item.Month == today.Month,
                    cancellationToken);

            if (snapshot is null)
            {
                snapshot = new FinanceMonthSnapshot
                {
                    UserId = userId,
                    Year = today.Year,
                    Month = today.Month,
                };
                _db.FinanceMonthSnapshots.Add(snapshot);
            }

            if (request.IncomeMonth.HasValue)
            {
                snapshot.IncomeAmount = decimal.Round(request.IncomeMonth.Value, 2, MidpointRounding.AwayFromZero);
            }

            if (request.SavedMonth.HasValue)
            {
                snapshot.SavedAmount = decimal.Round(request.SavedMonth.Value, 2, MidpointRounding.AwayFromZero);
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await BuildSummaryAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<FixedExpenseDto>> ListFixedExpensesAsync(CancellationToken cancellationToken)
    {
        await EnsureFinanceBasicsAsync(cancellationToken);
        var items = await _db.FixedExpenses
            .AsNoTracking()
            .Where(expense => expense.UserId == LocalIdentity.UserId)
            .OrderBy(expense => expense.SortOrder)
            .ThenBy(expense => expense.Title)
            .ToListAsync(cancellationToken);

        return items
            .GroupBy(expense => expense.Title, StringComparer.OrdinalIgnoreCase)
            .Select(group => group.OrderBy(expense => expense.SortOrder).ThenBy(expense => expense.CreatedAt).First())
            .OrderBy(expense => expense.SortOrder)
            .ThenBy(expense => expense.Title)
            .Select(MapFixed)
            .ToList();
    }

    public async Task<FixedExpenseDto?> UpdateFixedExpenseAsync(
        Guid id,
        UpdateFixedExpenseRequest request,
        CancellationToken cancellationToken)
    {
        await EnsureFinanceBasicsAsync(cancellationToken);
        var expense = await _db.FixedExpenses
            .FirstOrDefaultAsync(
                item => item.Id == id && item.UserId == LocalIdentity.UserId,
                cancellationToken);

        if (expense is null)
        {
            return null;
        }

        expense.Amount = decimal.Round(Math.Max(0, request.Amount), 2, MidpointRounding.AwayFromZero);
        await _db.SaveChangesAsync(cancellationToken);
        return MapFixed(expense);
    }

    public async Task<FixedExpenseDto> CreateFixedExpenseAsync(
        CreateFixedExpenseRequest request,
        CancellationToken cancellationToken)
    {
        await EnsureFinanceBasicsAsync(cancellationToken);

        var title = request.Title.Trim();
        if (title.Length == 0)
        {
            throw new ArgumentException("Informe o nome da despesa.");
        }

        if (title.Length > 120)
        {
            throw new ArgumentException("O nome pode ter no máximo 120 caracteres.");
        }

        var userId = LocalIdentity.UserId;
        var normalized = title.ToLowerInvariant();
        var exists = await _db.FixedExpenses.AnyAsync(
            expense => expense.UserId == userId
                && expense.Title.ToLower() == normalized,
            cancellationToken);

        if (exists)
        {
            throw new ArgumentException("Já existe uma despesa fixa com esse nome.");
        }

        var maxSort = await _db.FixedExpenses
            .Where(expense => expense.UserId == userId)
            .Select(expense => (int?)expense.SortOrder)
            .MaxAsync(cancellationToken) ?? -1;

        var amount = decimal.Round(Math.Max(0, request.Amount), 2, MidpointRounding.AwayFromZero);
        var expense = new FixedExpense
        {
            UserId = userId,
            Title = title,
            Amount = amount,
            SortOrder = maxSort + 1,
        };

        _db.FixedExpenses.Add(expense);
        await _db.SaveChangesAsync(cancellationToken);
        return MapFixed(expense);
    }

    public async Task<bool> DeleteFixedExpenseAsync(Guid id, CancellationToken cancellationToken)
    {
        await EnsureFinanceBasicsAsync(cancellationToken);

        var expense = await _db.FixedExpenses
            .FirstOrDefaultAsync(
                item => item.Id == id && item.UserId == LocalIdentity.UserId,
                cancellationToken);

        if (expense is null)
        {
            return false;
        }

        _db.FixedExpenses.Remove(expense);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<IReadOnlyList<FinanceTransactionDto>> ListTransactionsAsync(CancellationToken cancellationToken)
    {
        var transactions = await _db.FinancialTransactions
            .AsNoTracking()
            .Include(transaction => transaction.Category)
            .Where(transaction => transaction.UserId == LocalIdentity.UserId)
            .OrderByDescending(transaction => transaction.OccurredOn)
            .ThenByDescending(transaction => transaction.CreatedAt)
            .ToListAsync(cancellationToken);

        return transactions.Select(Map).ToList();
    }

    private async Task<FinanceSummaryDto> BuildSummaryAsync(CancellationToken cancellationToken)
    {
        var userId = LocalIdentity.UserId;
        var today = GoalMetricsCalculator.TodayInSaoPaulo();
        var monthStart = new DateOnly(today.Year, today.Month, 1);

        var accounts = await _db.FinancialAccounts
            .Where(account => account.UserId == userId)
            .ToListAsync(cancellationToken);

        var openingBalance = accounts.Sum(account => account.OpeningBalance);

        var transactions = await _db.FinancialTransactions
            .AsNoTracking()
            .Where(transaction => transaction.UserId == userId)
            .ToListAsync(cancellationToken);

        var balance = openingBalance + transactions.Sum(Net);

        var monthTransactions = transactions
            .Where(transaction => transaction.OccurredOn >= monthStart && transaction.OccurredOn <= today);

        var snapshot = await _db.FinanceMonthSnapshots
            .AsNoTracking()
            .FirstOrDefaultAsync(
                item => item.UserId == userId && item.Year == today.Year && item.Month == today.Month,
                cancellationToken);

        var incomeMonth = snapshot?.IncomeAmount
            ?? monthTransactions
                .Where(transaction => transaction.Type == TransactionType.Income)
                .Sum(transaction => transaction.Amount);

        var savedMonth = snapshot?.SavedAmount
            ?? monthTransactions
                .Where(transaction => transaction.Type == TransactionType.Saving)
                .Sum(transaction => transaction.Amount);

        var fixedExpenses = await _db.FixedExpenses
            .AsNoTracking()
            .Where(expense => expense.UserId == userId)
            .ToListAsync(cancellationToken);

        var expenseMonth = fixedExpenses
            .GroupBy(expense => expense.Title, StringComparer.OrdinalIgnoreCase)
            .Select(group => group.OrderBy(expense => expense.SortOrder).First().Amount)
            .Sum();

        var receivables = await _db.AccountReceivables
            .AsNoTracking()
            .Where(receivable => receivable.UserId == userId)
            .ToListAsync(cancellationToken);

        var receivableMonth = ReceivableScheduleCalculator.SumDueInMonth(receivables, today);

        var roundedManualIncome = decimal.Round(incomeMonth, 2, MidpointRounding.AwayFromZero);
        var roundedReceivable = decimal.Round(receivableMonth, 2, MidpointRounding.AwayFromZero);
        var roundedIncome = roundedManualIncome + roundedReceivable;
        var roundedExpense = decimal.Round(expenseMonth, 2, MidpointRounding.AwayFromZero);
        var roundedSaved = decimal.Round(savedMonth, 2, MidpointRounding.AwayFromZero);
        var remainingMonth = roundedIncome - roundedExpense - roundedSaved;

        return new FinanceSummaryDto(
            decimal.Round(balance, 2, MidpointRounding.AwayFromZero),
            roundedIncome,
            roundedManualIncome,
            roundedExpense,
            roundedSaved,
            decimal.Round(remainingMonth, 2, MidpointRounding.AwayFromZero),
            roundedReceivable);
    }

    private async Task EnsureFinanceBasicsAsync(CancellationToken cancellationToken)
    {
        var userId = LocalIdentity.UserId;
        await DedupeFixedExpensesAsync(userId, cancellationToken);

        if (!await _db.FinancialAccounts.AnyAsync(account => account.UserId == userId, cancellationToken))
        {
            _db.FinancialAccounts.Add(new FinancialAccount
            {
                UserId = userId,
                Name = "Conta principal",
                OpeningBalance = 0,
            });
            await _db.SaveChangesAsync(cancellationToken);
        }

        var hasAnyFixedExpense = await _db.FixedExpenses
            .AnyAsync(expense => expense.UserId == userId, cancellationToken);

        if (hasAnyFixedExpense)
        {
            return;
        }

        for (var index = 0; index < DefaultFixedExpenseTitles.Length; index++)
        {
            _db.FixedExpenses.Add(new FixedExpense
            {
                UserId = userId,
                Title = DefaultFixedExpenseTitles[index],
                Amount = 0,
                SortOrder = index,
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task DedupeFixedExpensesAsync(Guid userId, CancellationToken cancellationToken)
    {
        var all = await _db.FixedExpenses
            .Where(expense => expense.UserId == userId)
            .ToListAsync(cancellationToken);

        var duplicateGroups = all
            .GroupBy(expense => expense.Title, StringComparer.OrdinalIgnoreCase)
            .Where(group => group.Count() > 1);

        var removed = false;
        foreach (var group in duplicateGroups)
        {
            var keeper = group
                .OrderByDescending(expense => expense.Amount)
                .ThenBy(expense => expense.SortOrder)
                .ThenBy(expense => expense.CreatedAt)
                .First();

            var canonical = DefaultFixedExpenseTitles.FirstOrDefault(
                title => string.Equals(title, keeper.Title, StringComparison.OrdinalIgnoreCase));
            if (canonical is not null)
            {
                keeper.Title = canonical;
            }

            foreach (var duplicate in group.Where(expense => expense.Id != keeper.Id))
            {
                if (duplicate.Amount > keeper.Amount)
                {
                    keeper.Amount = duplicate.Amount;
                }

                _db.FixedExpenses.Remove(duplicate);
                removed = true;
            }
        }

        if (removed)
        {
            await _db.SaveChangesAsync(cancellationToken);
        }
    }

    private static decimal Net(FinancialTransaction transaction) => transaction.Type switch
    {
        TransactionType.Income => transaction.Amount,
        TransactionType.Expense => -transaction.Amount,
        TransactionType.Saving => -transaction.Amount,
        _ => 0,
    };

    private static FinanceTransactionDto Map(FinancialTransaction transaction)
    {
        var amount = transaction.Type switch
        {
            TransactionType.Income => transaction.Amount,
            TransactionType.Expense => -transaction.Amount,
            TransactionType.Saving => -transaction.Amount,
            _ => transaction.Amount,
        };

        return new FinanceTransactionDto(
            transaction.Id.ToString(),
            transaction.Title,
            transaction.Category?.Name ?? "Sem categoria",
            decimal.Round(amount, 2, MidpointRounding.AwayFromZero),
            transaction.Type switch
            {
                TransactionType.Income => "income",
                TransactionType.Expense => "expense",
                TransactionType.Saving => "saving",
                _ => "expense",
            },
            transaction.OccurredOn.ToString("yyyy-MM-dd"));
    }

    private static FixedExpenseDto MapFixed(FixedExpense expense) =>
        new(
            expense.Id.ToString(),
            expense.Title,
            decimal.Round(expense.Amount, 2, MidpointRounding.AwayFromZero));
}
namespace Assistente.Domain;

public enum GoalStatus
{
    InProgress = 0,
    Late = 1,
    Completed = 2,
}

public enum TransactionType
{
    Income = 0,
    Expense = 1,
    Saving = 2,
}

public enum MessageRole
{
    User = 0,
    Assistant = 1,
}

public enum IntegrationProvider
{
    Strava = 0,
    Gmail = 1,
    GoogleCalendar = 2,
    Wellhub = 3,
}

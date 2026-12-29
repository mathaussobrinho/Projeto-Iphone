using System.Diagnostics;
using System.Text;
using Microsoft.Extensions.Options;

namespace Assistente.Infrastructure.Voice;

public sealed class VoiceProcessRunner
{
    private readonly VoiceOptions _options;

    public VoiceProcessRunner(IOptions<VoiceOptions> options)
    {
        _options = options.Value;
    }

    public string RepoRoot =>
        string.IsNullOrWhiteSpace(_options.RepoRoot)
            ? Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."))
            : _options.RepoRoot;

    public async Task<(bool Ok, string StdOut, string StdErr)> RunPythonAsync(
        string relativeScript,
        IReadOnlyList<string> arguments,
        CancellationToken cancellationToken)
    {
        var scriptPath = Path.Combine(RepoRoot, relativeScript.Replace('/', Path.DirectorySeparatorChar));
        if (!File.Exists(scriptPath))
        {
            return (false, string.Empty, $"Script não encontrado: {scriptPath}");
        }

        var pythonPath = ResolvePythonPath();
        var startInfo = new ProcessStartInfo
        {
            FileName = pythonPath,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8,
        };

        startInfo.ArgumentList.Add(scriptPath);
        foreach (var argument in arguments)
        {
            startInfo.ArgumentList.Add(argument);
        }

        using var process = new Process { StartInfo = startInfo };
        process.Start();
        var stdoutTask = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var stderrTask = process.StandardError.ReadToEndAsync(cancellationToken);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(_options.TimeoutSeconds));
        try
        {
            await process.WaitForExitAsync(timeout.Token);
        }
        catch (OperationCanceledException)
        {
            try
            {
                process.Kill(entireProcessTree: true);
            }
            catch
            {
                // ignore
            }

            return (false, string.Empty, "Tempo limite ao executar o script de voz.");
        }

        var stdout = await stdoutTask;
        var stderr = await stderrTask;
        return (process.ExitCode == 0, stdout.Trim(), stderr.Trim());
    }

    private string ResolvePythonPath()
    {
        if (!string.IsNullOrWhiteSpace(_options.PythonPath) && File.Exists(_options.PythonPath))
        {
            return _options.PythonPath;
        }

        var venvPython = Path.Combine(RepoRoot, ".venv", "Scripts", "python.exe");
        if (File.Exists(venvPython))
        {
            return venvPython;
        }

        return string.IsNullOrWhiteSpace(_options.PythonPath) ? "python" : _options.PythonPath;
    }
}
# Sobe API (5080) + túnel Cloudflare rápido para o Muse.
# Execute no PowerShell a partir da raiz do repo: .\scripts\start-muse-stack.ps1

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

$apiDir = Join-Path $root "backend\Assistente.API"
$logDir = Join-Path $root ".cursor"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

Get-NetTCPConnection -LocalPort 5080 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }

Get-Process -Name cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

$env:ASPNETCORE_ENVIRONMENT = "Development"
Remove-Item Env:ExternalAccess__ApiKey -ErrorAction SilentlyContinue

Start-Process -FilePath "dotnet" -ArgumentList "run" -WorkingDirectory $apiDir -WindowStyle Minimized
Start-Sleep -Seconds 6

$errLog = Join-Path $logDir "cloudflared-err.log"
Start-Process -FilePath "cloudflared" -ArgumentList "tunnel", "--url", "http://127.0.0.1:5080" `
    -RedirectStandardError $errLog -WindowStyle Hidden

Start-Sleep -Seconds 6
$urlLine = Select-String -Path $errLog -Pattern "https://.*\.trycloudflare\.com" | Select-Object -First 1
if ($urlLine) {
    Write-Host "Túnel:" ($urlLine.Matches.Value)
    Write-Host "Atualize muse-handoff.local.txt com essa URL se mudou."
} else {
    Write-Host "cloudflared iniciado; leia $errLog para a URL."
}
Write-Host "API: http://127.0.0.1:5080/health"
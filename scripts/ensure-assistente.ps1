$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path $PSScriptRoot -Parent
$pgData = 'C:\Program Files\PostgreSQL\18\data'
$pgCtl = 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe'
$apiProject = Join-Path $repoRoot 'backend\Assistente.API\Assistente.API.csproj'
$logDir = Join-Path $env:LOCALAPPDATA 'Assistente'
$pgLog = Join-Path $logDir 'postgres.log'
$apiLog = Join-Path $logDir 'api.log'
$apiPidFile = Join-Path $logDir 'api.pid'

New-Item -ItemType Directory -Path $logDir -Force | Out-Null

function Test-PortListening([int]$Port) {
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

if (-not (Test-PortListening 5432)) {
    & $pgCtl -D $pgData -l $pgLog start | Out-Null
    Start-Sleep -Seconds 2
}

if (-not (Test-PortListening 5432)) {
    throw 'PostgreSQL nao iniciou na porta 5432.'
}

if (Test-Path $apiPidFile) {
    $existingPid = Get-Content $apiPidFile -ErrorAction SilentlyContinue
    if ($existingPid -and (Get-Process -Id $existingPid -ErrorAction SilentlyContinue)) {
        exit 0
    }
}

if (Test-PortListening 5080) {
    $owner = (Get-NetTCPConnection -LocalPort 5080 -State Listen | Select-Object -First 1).OwningProcess
    if ($owner) {
        Set-Content -Path $apiPidFile -Value $owner
        exit 0
    }
}

$env:ASPNETCORE_ENVIRONMENT = 'Development'
$startInfo = @{
    FilePath               = 'dotnet'
    ArgumentList           = @('run', '--project', $apiProject, '--no-launch-profile')
    WorkingDirectory       = Join-Path $repoRoot 'backend'
    WindowStyle            = 'Hidden'
    RedirectStandardOutput = $apiLog
    RedirectStandardError  = $apiLog
    PassThru               = $true
}

$apiProcess = Start-Process @startInfo
Set-Content -Path $apiPidFile -Value $apiProcess.Id

for ($attempt = 0; $attempt -lt 20; $attempt++) {
    if (Test-PortListening 5080) {
        exit 0
    }

    Start-Sleep -Milliseconds 500
}

throw 'A API nao iniciou na porta 5080.'
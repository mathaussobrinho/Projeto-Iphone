# Copia o Postgres local (assistente) para a VPS em /opt/assistente
$ErrorActionPreference = "Stop"
$Vps = "root@209.50.241.220"
$DevSettings = Join-Path (Split-Path -Parent $PSScriptRoot) "backend\Assistente.API\appsettings.Development.json"
$cfg = Get-Content $DevSettings -Raw | ConvertFrom-Json
$conn = $cfg.ConnectionStrings.Database
if ($conn -notmatch 'Password=([^;]+)') { throw "Connection string sem senha." }
$env:PGPASSWORD = $Matches[1]
$pgDump = "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"
if (-not (Test-Path $pgDump)) { throw "pg_dump não encontrado (PostgreSQL 18)." }

$sql = Join-Path $env:TEMP "assistente-migrate.sql"
Write-Host "Gerando dump local..."
& $pgDump -h 127.0.0.1 -p 5432 -U postgres -d assistente --no-owner --no-acl --format=plain -f $sql

Write-Host "Enviando e restaurando na VPS..."
scp $sql "${Vps}:/tmp/assistente-migrate.sql"
scp (Join-Path $PSScriptRoot "vps-restore-db.sh") "${Vps}:/tmp/vps-restore-db.sh"
ssh $Vps "chmod +x /tmp/vps-restore-db.sh && bash /tmp/vps-restore-db.sh"

Write-Host "Migração concluída. Teste: https://api.mathaus.site/health" -ForegroundColor Green
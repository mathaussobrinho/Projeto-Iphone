# Deploy Assistente Pessoal em root@209.50.241.220 (/opt/assistente)
$ErrorActionPreference = "Stop"
$Vps = "root@209.50.241.220"
$Remote = "/opt/assistente"
$Root = Split-Path -Parent $PSScriptRoot
$Archive = Join-Path $env:TEMP "assistente-src.tar"
$DevSettings = Join-Path $Root "backend\Assistente.API\appsettings.Development.json"

if (-not (Test-Path $DevSettings)) {
    throw "Crie appsettings.Development.json a partir do .example (senha DB e ApiKey)."
}

$cfg = Get-Content $DevSettings -Raw | ConvertFrom-Json
$apiKey = $cfg.ExternalAccess.ApiKey
$strava = $cfg.Integrations.Strava
if ([string]::IsNullOrWhiteSpace($apiKey)) {
    throw "ExternalAccess:ApiKey vazio em appsettings.Development.json"
}

$pgPassword = [Convert]::ToBase64String((1..24 | ForEach-Object { Get-Random -Maximum 256 }))
$redirectUri = "https://api.mathaus.site/api/integrations/strava/callback"
$envContent = @"
POSTGRES_PASSWORD=$pgPassword
EXTERNAL_API_KEY=$apiKey
STRAVA_CLIENT_ID=$($strava.ClientId)
STRAVA_CLIENT_SECRET=$($strava.ClientSecret)
STRAVA_REDIRECT_URI=$redirectUri
"@

Write-Host "Empacotando backend + infra..."
if (Test-Path $Archive) { Remove-Item $Archive -Force }
Push-Location $Root
try {
    tar -cf $Archive `
        --exclude=backend/**/bin `
        --exclude=backend/**/obj `
        --exclude=mobile `
        --exclude=.git `
        backend infra
} finally {
    Pop-Location
}

Write-Host "Enviando para ${Vps}:${Remote}..."
ssh $Vps "mkdir -p $Remote"
scp $Archive "${Vps}:/tmp/assistente-src.tar"
$envFile = Join-Path $env:TEMP "assistente-prod.env"
Set-Content -Path $envFile -Value $envContent -NoNewline
scp $envFile "${Vps}:${Remote}/.env"

ssh $Vps @"
set -e
cd $Remote
rm -rf backend infra
tar -xf /tmp/assistente-src.tar -C $Remote
rm -f /tmp/assistente-src.tar
docker compose -p assistente -f infra/docker-compose.prod.yml --env-file .env up -d --build
sleep 5
curl -sf http://127.0.0.1:5080/health
"@

Write-Host "Configurando nginx (api.mathaus.site)..."
scp (Join-Path $Root "infra\nginx-api.mathaus.site.conf") "${Vps}:/etc/nginx/sites-available/api.mathaus.site"
ssh $Vps @"
set -e
if [ ! -f /etc/letsencrypt/live/api.mathaus.site/fullchain.pem ]; then
  certbot certonly --nginx -d api.mathaus.site --non-interactive --agree-tos -m mathaus@sysmath.com.br || certbot certonly --webroot -w /var/www/html -d api.mathaus.site --non-interactive --agree-tos -m mathaus@sysmath.com.br
fi
ln -sf /etc/nginx/sites-available/api.mathaus.site /etc/nginx/sites-enabled/api.mathaus.site
nginx -t
systemctl reload nginx
curl -sf https://api.mathaus.site/health
"@

Write-Host ""
Write-Host "Deploy OK: https://api.mathaus.site" -ForegroundColor Green
Write-Host "No mobile/.env use: EXPO_PUBLIC_API_URL=https://api.mathaus.site"
Remove-Item $envFile -Force -ErrorAction SilentlyContinue
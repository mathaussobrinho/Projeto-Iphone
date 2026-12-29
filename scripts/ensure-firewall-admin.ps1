$ruleName = 'Assistente API 5080'
$existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue

if (-not $existing) {
    New-NetFirewallRule `
        -DisplayName $ruleName `
        -Direction Inbound `
        -Protocol TCP `
        -LocalPort 5080 `
        -Action Allow `
        -Profile Any | Out-Null
}

try {
    Start-Service postgresql-x64-18 -ErrorAction SilentlyContinue
} catch {
    # pg_ctl no script principal cobre quando o servico nao pode abrir
}
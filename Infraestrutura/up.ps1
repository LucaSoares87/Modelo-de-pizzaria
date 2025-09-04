\
# up.ps1 - Sobe a stack usando o docker compose localizado em Infraestrutura/
param(
    [switch]$Rebuild = $false
)

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptPath

$composeArgs = @("compose","-f","./docker-compose.yml","up","-d")
if ($Rebuild) { $composeArgs += "--build" }

docker @composeArgs

Write-Host "`n✅ Stack iniciada. Acesse:" -ForegroundColor Green
Write-Host "   Backend: http://localhost:3000" -ForegroundColor Yellow
Write-Host "   Web:     http://localhost" -ForegroundColor Yellow

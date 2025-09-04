# Pizzaria Passira - Simulação Local (porta 3001)
# Passos:
# 1) Em outra janela, rode: cd .\Backend ; npm run dev  (veja "API online na porta 3001 (simulate=true)")
# 2) Execute este script: powershell -NoProfile -ExecutionPolicy Bypass -File .\simulate_passira.ps1

$ErrorActionPreference = "Stop"
$base = "http://localhost:3001"

# >>>>>> ALTERE AQUI se quiser seu telefone (em modo simulado é só texto):
$telefone = "whatsapp:+5581995194990"

Write-Host "===> Testando API em $base ..." -ForegroundColor Cyan

# Health
try {
  $health = Invoke-RestMethod "$base/api/health"
  Write-Host "Health:" ($health | ConvertTo-Json -Compress)
} catch {
  Write-Host "Falhou /api/health: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

# Produtos
try {
  $produtos = Invoke-RestMethod "$base/api/produtos"
  if (-not $produtos -or $produtos.Count -eq 0) { throw "Sem produtos." }
  Write-Host "Qtd. de produtos:" $produtos.Count
  $primeiro = $produtos[0]
  Write-Host "Usando primeiro produto:" ($primeiro | ConvertTo-Json -Compress)
} catch {
  Write-Host "Falhou /api/produtos: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

# Criar pedido
try {
  $pedidoBody = @{
    cliente = @{ nome = "Lucas"; telefone = $telefone }
    itens   = @(@{ id = $primeiro.id; nome = $primeiro.nome; preco = $primeiro.preco; qtd = 1 })
  } | ConvertTo-Json -Depth 5

  $pedido = Invoke-RestMethod -Uri "$base/api/pedidos" -Method Post -ContentType "application/json" -Body $pedidoBody
  Write-Host "Pedido criado:" ($pedido | ConvertTo-Json -Depth 5)
} catch {
  Write-Host "Falhou criar pedido: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

# Confirmar via webhook (Body=1)
try {
  $headers = @{ "Content-Type" = "application/x-www-form-urlencoded" }
  $confirm = Invoke-RestMethod -Uri "$base/webhook/whatsapp" -Method Post -Headers $headers -Body ("From=" + $telefone + "&Body=1&ProfileName=Lucas")
  Write-Host "Webhook confirm:" ($confirm | ConvertTo-Json -Compress)
} catch {
  Write-Host "Falhou webhook (confirm): $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "`n===> Simulação concluída." -ForegroundColor Green
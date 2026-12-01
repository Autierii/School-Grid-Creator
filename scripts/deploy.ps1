# Atualiza o servidor para a versao da main e reinicia.
# Chamado pelo GitHub Actions (POST /api/deploy) ou a mao:  powershell -File scripts\deploy.ps1
# Log em deploy.log (raiz do repositorio); saida do servidor em servidor.log.

$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$log = Join-Path $raiz 'deploy.log'
$trava = Join-Path $raiz 'deploy.lock'
$porta = 3001

function Log($msg) { Add-Content -LiteralPath $log -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg" -Encoding UTF8 }

# Roda um comando no cmd (stdout/stderr no log) e para tudo se ele falhar.
function Rodar($descricao, $comando) {
  Log "-> $descricao"
  cmd /c "$comando >> `"$log`" 2>&1"
  if ($LASTEXITCODE -ne 0) { throw "$descricao falhou (codigo $LASTEXITCODE)" }
}

function PararServidor {
  $conexoes = Get-NetTCPConnection -LocalPort $porta -State Listen -ErrorAction SilentlyContinue
  foreach ($c in $conexoes) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue }
  if ($conexoes) { Start-Sleep -Seconds 2 }
}

function IniciarServidor {
  $saida = Join-Path $raiz 'servidor.log'
  Start-Process powershell.exe -WindowStyle Hidden -WorkingDirectory $raiz `
    -ArgumentList '-NoProfile', '-Command', "npm start *> '$saida'"
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 1
    try {
      $saude = Invoke-RestMethod "http://127.0.0.1:$porta/api/health" -TimeoutSec 2
      Log "Servidor no ar (versao $($saude.versao))."
      return
    } catch { }
  }
  Log 'ERRO: o servidor nao respondeu em 60 s. Veja servidor.log.'
}

if ((Test-Path $trava) -and (Get-Item $trava).LastWriteTime -gt (Get-Date).AddMinutes(-15)) {
  Log 'Ja existe uma atualizacao em andamento; ignorando.'
  exit 1
}
New-Item -ItemType File -Path $trava -Force | Out-Null

$parou = $false
try {
  Start-Sleep -Seconds 2  # deixa terminar a requisicao que pediu a atualizacao
  Set-Location -LiteralPath $raiz
  Log '==== Atualizacao iniciada ===='

  $ramo = (git rev-parse --abbrev-ref HEAD).Trim()
  if ($ramo -ne 'main') { throw "o repositorio esta no ramo '$ramo', nao na main" }
  Rodar 'git fetch' 'git fetch origin main'
  Rodar 'git merge (so avanca; para se houver alteracoes locais em conflito)' 'git merge --ff-only origin/main'
  Log "Codigo na versao $((git rev-parse HEAD).Trim())."

  # Copia do banco antes de mexer no schema (guarda as 10 mais recentes).
  $banco = Join-Path $raiz 'backend\prisma\dev.db'
  if (Test-Path $banco) {
    $copias = Join-Path $raiz 'backend\prisma\backups'
    New-Item -ItemType Directory -Path $copias -Force | Out-Null
    Copy-Item $banco (Join-Path $copias "dev-$(Get-Date -Format 'yyyyMMdd-HHmmss').db")
    Get-ChildItem $copias -Filter 'dev-*.db' | Sort-Object Name -Descending | Select-Object -Skip 10 | Remove-Item
  }

  # O Prisma nao consegue regerar o cliente com o servidor usando a DLL dele.
  PararServidor
  $parou = $true
  Rodar 'dependencias (raiz)' 'npm install --no-audit --no-fund'
  Rodar 'dependencias (backend)' 'npm --prefix backend install --no-audit --no-fund'
  Rodar 'dependencias (frontend)' 'npm --prefix frontend install --no-audit --no-fund'
  Rodar 'banco de dados' 'npm --prefix backend run db:push'
  Rodar 'build' 'npm run build'
  Log 'Atualizacao concluida.'
} catch {
  Log "ERRO: $($_.Exception.Message)"
} finally {
  if ($parou -or -not (Get-NetTCPConnection -LocalPort $porta -State Listen -ErrorAction SilentlyContinue)) { IniciarServidor }
  Remove-Item -LiteralPath $trava -Force -ErrorAction SilentlyContinue
}

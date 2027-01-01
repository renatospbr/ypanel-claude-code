# Instalador do YPanel: reconhece Claude Desktop, VS Code, Claude Code e OpenCode e instala em todos os que servem.
#   instalar.cmd            mostra o que encontrou, pergunta uma vez e instala
#   instalar.cmd -Simular   só mostra; não grava nem executa nada
param([switch]$Simular, [switch]$SoFuncoes)
$ErrorActionPreference = 'Stop'
# A 2.6.4 é a primeira com a permissão server-rpc, que o painel usa (contrato 1.22).
$MinimoOpenCode = [version]'2.6.4'
$PartesOpenCode = 'package.json', 'src', 'gui', 'videos'

function Get-VersaoOpenCode {
  $chaves = 'HKCU:\Software', 'HKLM:\Software', 'HKLM:\Software\WOW6432Node' | ForEach-Object { "$_\Microsoft\Windows\CurrentVersion\Uninstall\*" }
  $achado = Get-ItemProperty $chaves -ErrorAction SilentlyContinue |
    Where-Object { $_.PSObject.Properties['DisplayName'] -and $_.DisplayName -match '^OpenCode(\s|$)' } | Select-Object -First 1
  if ($achado) { [string]$achado.DisplayVersion }
}

function Get-JsonSeguro($Arquivo) {
  if (-not (Test-Path -LiteralPath $Arquivo -PathType Leaf)) { return }
  try { Get-Content -LiteralPath $Arquivo -Raw -Encoding UTF8 | ConvertFrom-Json } catch { }
}

# Só lê. Devolve um item por ambiente: Nome, Encontrado, Detalhe, Acao (instalar, nada, pular) e Motivo.
function Find-Ambientes($Casa, $Local, $VersaoOpenCode, $ComandoClaude, $PastaClaude, $Pacote) {
  $primeiro = { param($padrao) Get-ChildItem -Path $padrao -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 }

  $extensao = & $primeiro "$Casa\.vscode\extensions\anthropic.claude-code-*"
  $desktop = & $primeiro "$Local\Packages\Claude_*"
  if (-not $desktop) { $desktop = & $primeiro "$Local\AnthropicClaude" }
  # Sem o comando no PATH, serve o que vem dentro da extensão do VS Code.
  if (-not $ComandoClaude -and $extensao) {
    $embutido = Join-Path $extensao.FullName 'resources\native-binary\claude.exe'
    if (Test-Path -LiteralPath $embutido) { $ComandoClaude = $embutido }
  }

  # Claude Desktop, VS Code e Claude Code usam a mesma configuração: uma instalação vale para os três.
  $config = Get-JsonSeguro "$Casa\.claude\settings.json"
  $jaTem = ''
  if ($config) {
    if ($config.PSObject.Properties['env'] -and $config.env.PSObject.Properties['CLAUDE_CODE_PLUGIN_DIRS']) {
      foreach ($pasta in ([string]$config.env.CLAUDE_CODE_PLUGIN_DIRS -split ';' | Where-Object { $_ })) {
        $manifesto = Get-JsonSeguro (Join-Path $pasta '.claude-plugin\plugin.json')
        if ($manifesto -and $manifesto.name -like 'ypanel*') { $jaTem = "já em uso ($($manifesto.name) $($manifesto.version))" }
      }
    }
    if (-not $jaTem -and $config.PSObject.Properties['enabledPlugins']) {
      $nome = $config.enabledPlugins.PSObject.Properties | Where-Object { $_.Name -like 'ypanel*' -and $_.Value } | Select-Object -First 1
      if ($nome) { $jaTem = "já instalado ($($nome.Name))" }
    }
  }
  foreach ($a in @(
      @{ Nome = 'Claude Desktop'; Achou = [bool]$desktop; Detalhe = '' }
      @{ Nome = 'VS Code'; Achou = [bool]$extensao; Detalhe = $(if ($extensao) { $extensao.Name -replace '^anthropic\.claude-code-([\d.]+).*$', 'extensão $1' }) }
      @{ Nome = 'Claude Code'; Achou = [bool]$ComandoClaude; Detalhe = $ComandoClaude })) {
    $acao, $motivo = if (-not $a.Achou) { 'pular', 'não encontrado neste computador' }
      elseif ($jaTem) { 'nada', $jaTem }
      elseif (-not $ComandoClaude) { 'pular', 'falta o comando do Claude Code; instale-o em https://code.claude.com/docs e rode de novo' }
      elseif (-not $PastaClaude) { 'pular', 'a parte do Claude não está neste pacote' }
      else { 'instalar', '' }
    [pscustomobject]@{ Nome = $a.Nome; Familia = 'claude'; Encontrado = $a.Achou; Detalhe = $a.Detalhe; Acao = $acao; Motivo = $motivo; Comando = $ComandoClaude; Origem = $PastaClaude; Destino = '' }
  }

  $destino = Join-Path $Casa '.config\opencode\plugins\ypanel'
  $versao = $null
  $achou = [bool]$VersaoOpenCode -or (Test-Path -LiteralPath "$Local\Programs\ai.opencode.desktop")
  $legivel = [version]::TryParse(($VersaoOpenCode -replace '[-+].*$', ''), [ref]$versao)
  $instalado = Get-JsonSeguro (Join-Path $destino 'package.json')
  $acao, $motivo = if (-not $achou) { 'pular', 'não encontrado neste computador' }
    elseif (-not $legivel) { 'pular', 'versão não reconhecida; atualize o OpenCode e rode de novo' }
    elseif ($versao -lt $MinimoOpenCode) { 'pular', "versão antiga; o painel precisa da $MinimoOpenCode ou mais nova. Atualize o OpenCode e rode de novo" }
    elseif ((Test-Path -LiteralPath $destino) -and (-not $instalado -or $instalado.name -ne 'ypanel-opencode')) { 'pular', "a pasta $destino já existe e não é do YPanel" }
    elseif ($instalado -and $instalado.version -eq (Get-JsonSeguro (Join-Path $Pacote 'package.json')).version) { 'nada', "já instalado ($($instalado.version))" }
    else { 'instalar', '' }
  [pscustomobject]@{ Nome = 'OpenCode'; Familia = 'opencode'; Encontrado = $achou; Detalhe = $VersaoOpenCode; Acao = $acao; Motivo = $motivo; Comando = ''; Origem = $Pacote; Destino = $destino }
}

# O OpenCode acha sozinho os pacotes desta pasta: o opencode.json da pessoa não é tocado.
function Install-NoOpenCode($Origem, $Destino) {
  New-Item -ItemType Directory -Force $Destino | Out-Null
  $partes = $PartesOpenCode
  # pastas.json é opcional e pessoal: nunca passa por cima do que já existe.
  if ((Test-Path -LiteralPath (Join-Path $Origem 'pastas.json')) -and -not (Test-Path -LiteralPath (Join-Path $Destino 'pastas.json'))) { $partes += 'pastas.json' }
  foreach ($parte in $partes) { Copy-Item -LiteralPath (Join-Path $Origem $parte) -Destination $Destino -Recurse -Force }
}

function Install-NoClaude($Comando, $Origem) {
  $mercado = (Get-JsonSeguro (Join-Path $Origem '.claude-plugin\marketplace.json'))
  & $Comando plugin marketplace add $Origem
  & $Comando plugin install "$($mercado.plugins[0].name)@$($mercado.name)"
  if ($LASTEXITCODE -ne 0) { throw "o Claude Code respondeu com o erro $LASTEXITCODE" }
}

if ($SoFuncoes) { return }
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$claude = Get-Command claude -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$pastaClaude = $PSScriptRoot, (Join-Path (Split-Path $PSScriptRoot) 'ypanel-claude-code') |
  Where-Object { Test-Path -LiteralPath (Join-Path $_ '.claude-plugin\marketplace.json') } | Select-Object -First 1
$ambientes = @(Find-Ambientes $env:USERPROFILE $env:LOCALAPPDATA (Get-VersaoOpenCode) $claude.Source $pastaClaude $PSScriptRoot)

Write-Host "`nYPanel - Mod · View Monitor`n"
foreach ($a in $ambientes) {
  $sinal = if (-not $a.Encontrado) { '–' } elseif ($a.Acao -eq 'pular') { '!' } else { '✓' }
  $fim = if ($a.Acao -eq 'instalar') { 'vai instalar' } else { $a.Motivo }
  Write-Host "  $sinal $($a.Nome)$(if ($a.Detalhe) { " · $($a.Detalhe)" }) → $fim"
}
$fazer = @($ambientes | Where-Object Acao -eq 'instalar')
Write-Host ''
if ($Simular) { Write-Host 'Simulação: nada foi gravado nem executado.'; exit 0 }
if ($fazer.Count -eq 0) { Write-Host 'Nada a instalar.'; exit 0 }
if ((Read-Host "Instalar em: $($fazer.Nome -join ', ')? [S/n]") -notmatch '^\s*(s|sim|)\s*$') { Write-Host 'Nada foi instalado.'; exit 0 }

$falhas = 0
foreach ($grupo in $fazer | Group-Object Familia) {
  $a = $grupo.Group[0]
  try {
    if ($a.Familia -eq 'opencode') { Install-NoOpenCode $a.Origem $a.Destino } else { Install-NoClaude $a.Comando $a.Origem }
    Write-Host "✓ Instalado em: $($grupo.Group.Nome -join ', ')"
  } catch {
    $falhas++
    Write-Host "✗ Não instalado em $($grupo.Group.Nome -join ', '): $($_.Exception.Message)"
  }
}
Write-Host "`nAbra o projeto no programa e digite /YPanel. O OpenCode pede para aprovar o painel na primeira vez."
exit $falhas

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$venv = Join-Path $repoRoot '.venv'
$python = Join-Path $venv 'Scripts/python.exe'

if (-not (Test-Path $python)) {
  python -m venv $venv
}

& $python -m pip install --upgrade pip
& $python -m pip install faster-whisper

$ttsDir = Join-Path $repoRoot 'ai\tts'
$piperDir = Join-Path $ttsDir 'piper'
$modelsDir = Join-Path $ttsDir 'models'
New-Item -ItemType Directory -Path $piperDir, $modelsDir -Force | Out-Null

$piperZip = Join-Path $env:TEMP 'piper_windows_amd64.zip'
if (-not (Test-Path (Join-Path $piperDir 'piper.exe'))) {
  Invoke-WebRequest -Uri 'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip' -OutFile $piperZip
  Expand-Archive -Path $piperZip -DestinationPath $piperDir -Force
  $nested = Get-ChildItem $piperDir -Recurse -Filter 'piper.exe' | Select-Object -First 1
  if ($nested -and $nested.DirectoryName -ne $piperDir) {
    Copy-Item (Join-Path $nested.DirectoryName '*') $piperDir -Recurse -Force
  }
}

$modelBase = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/faber/medium'
$modelOnnx = Join-Path $modelsDir 'pt_BR-faber-medium.onnx'
$modelJson = Join-Path $modelsDir 'pt_BR-faber-medium.onnx.json'
if (-not (Test-Path $modelOnnx)) {
  Invoke-WebRequest -Uri "$modelBase/pt_BR-faber-medium.onnx" -OutFile $modelOnnx
}
if (-not (Test-Path $modelJson)) {
  Invoke-WebRequest -Uri "$modelBase/pt_BR-faber-medium.onnx.json" -OutFile $modelJson
}

Write-Host 'Voz: ambiente Python e arquivos do Piper preparados.'
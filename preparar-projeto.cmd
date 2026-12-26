@echo off
chcp 65001 >nul
if "%~1"=="" (
  echo Arraste a pasta do seu projeto para cima deste arquivo.
  echo Ou use: preparar-projeto.cmd "C:\caminho\do\projeto"
  pause
  exit /b 1
)
if not exist "%~1\" (
  echo Pasta não encontrada: %~1
  pause
  exit /b 1
)
set "DESTINO=%~1\relatorios_execucoes"
set "EXEMPLO=%DESTINO%\prompts\v1.md"
set "NOVO="
if not exist "%EXEMPLO%" set "NOVO=1"
rem /XC /XN /XO: nada que já existe é substituído.
robocopy "%~dp0modelos" "%DESTINO%" /E /XC /XN /XO /COPY:D /NJH /NJS /NDL /NP
if errorlevel 8 (
  echo Não foi possível preparar o projeto.
  pause
  exit /b 1
)
rem Data de agora no exemplo: com mais de 24 h, o painel o trata como antigo.
if defined NOVO powershell -NoProfile -Command "(Get-Item -LiteralPath $env:EXEMPLO).LastWriteTime = Get-Date"
echo.
echo Projeto preparado: %DESTINO%
echo Abra o Claude Code nessa pasta de projeto e digite /YPanel
pause
exit /b 0

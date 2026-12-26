@echo off
chcp 65001 >nul
where claude >nul 2>nul
if errorlevel 1 (
  echo O Claude Code não foi encontrado. Instale-o primeiro: https://code.claude.com/docs
  pause
  exit /b 1
)
set "PASTA=%~dp0"
echo Instalando o YPanel a partir de %PASTA%
call claude plugin marketplace add "%PASTA:~0,-1%"
call claude plugin install ypanel-mod-view-monitor@ypanel
if errorlevel 1 (
  echo A instalação falhou. Leia a mensagem acima.
  pause
  exit /b 1
)
echo.
echo Pronto. Não apague nem mova esta pasta.
echo Abra o Claude Code na pasta do seu projeto e digite /YPanel
pause

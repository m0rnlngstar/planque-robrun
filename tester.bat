@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installez-le depuis https://nodejs.org puis relancez.
  pause
  exit /b 1
)
echo.
echo   1. Ouvrir le site dans le navigateur (test manuel)
echo   2. Lancer les tests automatiques
echo.
choice /c 12 /n /m "Votre choix (1 ou 2) : "
if errorlevel 2 goto auto
node scripts\serve.mjs 8000
goto end
:auto
node scripts\test.mjs
pause
:end

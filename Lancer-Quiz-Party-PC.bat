@echo off
rem Quiz Party : jouer sur ce PC avec les telephones comme pupitres (meme Wi-Fi, sans Internet).
rem Double-cliquez sur ce fichier. Laissez la fenetre ouverte pendant la partie.
chcp 65001 >nul
title Quiz Party - relais local
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js est introuvable sur ce PC.
  echo  Installez la version LTS depuis https://nodejs.org
  echo  ou, dans un terminal : winget install OpenJS.NodeJS.LTS
  echo  puis relancez ce fichier.
  echo.
  pause
  exit /b 1
)
node "tools\relais-local\relais.mjs" %*
echo.
pause
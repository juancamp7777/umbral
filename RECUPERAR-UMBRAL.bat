@echo off
chcp 65001 >nul
title Recuperar Umbral
cd /d "%~dp0"
echo.
echo  ===== RECUPERAR CODIGO DE UMBRAL DESDE VERCEL =====
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  No encontre Node.js. Instalalo desde https://nodejs.org ^(boton LTS^) y vuelve a abrir este archivo.
  start https://nodejs.org
  pause
  exit /b 1
)
if not exist "recuperar-umbral.mjs" (
  echo  Falta recuperar-umbral.mjs en esta misma carpeta.
  pause
  exit /b 1
)
echo  Paso 1 de 3: iniciar sesion en Vercel.
echo  Se abrira el navegador: solo confirma con un clic. Si pregunta algo aqui, presiona Enter.
echo.
call npx --yes vercel@latest login
echo.
echo  Paso 2 de 3: descargando el codigo...
echo.
node recuperar-umbral.mjs
if errorlevel 1 (
  echo.
  echo  Algo fallo. Toma una captura de esta ventana y enviasela a Claude.
  pause
  exit /b 1
)
echo.
echo  Paso 3 de 3: comprimiendo en umbral-src.zip...
powershell -NoProfile -Command "Compress-Archive -Path 'umbral-src\*' -DestinationPath 'umbral-src.zip' -Force"
echo.
echo  LISTO. Arrastra el archivo umbral-src.zip al chat de Claude.
explorer /select,"%~dp0umbral-src.zip"
pause

@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e abra de novo. & pause & exit /b)
start "" http://localhost:8080
start "" http://localhost:8080/editar.html
node server.js
pause

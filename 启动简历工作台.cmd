@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 Resume OS...
start "" /b cmd /c "timeout /t 4 >nul & start http://localhost:3000"
npm run dev
pause

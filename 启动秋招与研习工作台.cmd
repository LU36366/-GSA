@echo off
setlocal
cd /d "%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$listener = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue;" ^
  "if (-not $listener) {" ^
  "  $npm = (Get-Command npm.cmd).Source;" ^
  "  Start-Process -FilePath $npm -ArgumentList @('exec','--','vite','preview','--config','vite.pages.config.ts','--host','127.0.0.1','--port','4173') -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -RedirectStandardOutput 'preview.stdout.log' -RedirectStandardError 'preview.stderr.log';" ^
  "  $deadline = (Get-Date).AddSeconds(15);" ^
  "  do { Start-Sleep -Milliseconds 400; $listener = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue } while (-not $listener -and (Get-Date) -lt $deadline);" ^
  "}" ^
  "if ($listener) { Start-Process 'http://127.0.0.1:4173/#learn' } else { Write-Host '网站启动失败，请查看 preview.stderr.log'; Read-Host '按回车键关闭' }"

endlocal

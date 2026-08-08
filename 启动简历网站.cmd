@echo off
setlocal
cd /d "%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue;" ^
  "if (-not $listener) {" ^
  "  $npm = (Get-Command npm.cmd).Source;" ^
  "  Start-Process -FilePath $npm -ArgumentList @('run','dev','--','--host','127.0.0.1') -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -RedirectStandardOutput 'dev.stdout.log' -RedirectStandardError 'dev.stderr.log';" ^
  "  $deadline = (Get-Date).AddSeconds(20);" ^
  "  do { Start-Sleep -Milliseconds 500; $listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue } while (-not $listener -and (Get-Date) -lt $deadline);" ^
  "}" ^
  "if ($listener) { Start-Process 'http://localhost:3000/' } else { Write-Host '网站启动失败，请查看 dev.stderr.log'; Read-Host '按回车键关闭' }"

endlocal

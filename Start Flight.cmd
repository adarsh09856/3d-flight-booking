@echo off
setlocal
cd /d "%~dp0Source"
set "PORT=4186"
set "FLIGHT_DB="
where node.exe >nul 2>nul
if errorlevel 1 goto standalone
node -e "fetch('http://127.0.0.1:4186/').then(r=>r.text()).then(t=>process.exit(t.includes('Flight booking')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
 start "" "http://127.0.0.1:4186/"
 exit /b 0
)
if not exist node_modules\three\package.json goto standalone
echo Keep this window open during your booking session.
start "" /b node -e "setTimeout(()=>require('node:child_process').execFile('explorer.exe',['http://127.0.0.1:4186/']),1100)"
node server.js
if errorlevel 1 goto standalone
exit /b 0
:standalone
start "" "%~dp0Exports\Flight.html"


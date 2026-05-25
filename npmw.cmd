@echo off
setlocal
set "NODE_EXE=C:\Program Files\nodejs\node.exe"
set "NPM_CLI=C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js"

if not exist "%NODE_EXE%" (
  echo Node.js executable not found: "%NODE_EXE%"
  exit /b 1
)

if not exist "%NPM_CLI%" (
  echo npm CLI not found: "%NPM_CLI%"
  exit /b 1
)

"%NODE_EXE%" "%NPM_CLI%" %*
exit /b %ERRORLEVEL%

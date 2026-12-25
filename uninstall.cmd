@echo off
node "%~dp0scripts\uninstall.mjs" %*
exit /b %ERRORLEVEL%

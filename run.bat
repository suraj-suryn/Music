@echo off
REM Double-click launcher for Windows — runs run.ps1 with a scoped execution-policy bypass
REM (only affects this one invocation, not your system-wide PowerShell policy).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0run.ps1"

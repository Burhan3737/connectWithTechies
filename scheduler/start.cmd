@echo off
title Refresh scheduler - close this window to turn it off
cd /d "%~dp0.."
node scheduler\server.mjs
pause

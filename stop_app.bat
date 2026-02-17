@echo off
echo Stopping Pulse...
echo.
echo WARNING: This will close ALL Node.js processes on your computer.
echo.
taskkill /F /IM node.exe
echo.
echo Application stopped.
pause

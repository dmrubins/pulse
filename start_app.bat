@echo off
echo Starting Pulse...

:: Start Server
start "Pulse Server" cmd /k "cd server && npm start"

:: Start Client (Frontend)
:: --host 0.0.0.0 allows access from other devices on the network
start "Pulse Client" cmd /k "cd client && npm run dev -- --host"

echo.
echo Application started!
echo ---------------------------------------
echo Access on this computer: http://localhost:3000
echo.
echo To access from your phone:
echo 1. Ensure phone is on the same Wi-Fi.
echo 2. Check the "Client" window for the "Network" URL (e.g., http://192.168.1.X:3000).
echo ---------------------------------------
pause

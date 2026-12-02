@echo off
echo ===================================================
echo Starting FinMate AI Full Stack Ecosystem...
echo ===================================================

start "FinMate Backend (:8000)" cmd /k "call start_backend.bat"
timeout /t 2 /nobreak >nul

start "Banking Simulator (:8001)" cmd /k "call start_simulator.bat"
timeout /t 2 /nobreak >nul

start "FinMate Frontend (:5173)" cmd /k "call start_frontend.bat"
timeout /t 3 /nobreak >nul

start http://localhost:5173

echo All services launched!
echo - Frontend: http://localhost:5173
echo - Backend: http://localhost:8000 (Docs: /docs)
echo - Simulator: http://localhost:8001 (Docs: /docs)

@echo off
echo Starting FinMate AI Frontend on http://localhost:5173...
set PATH=C:\Program Files\nodejs;%PATH%
cd frontend
npm run dev -- --host 0.0.0.0 --port 5173

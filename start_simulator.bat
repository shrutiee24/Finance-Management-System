@echo off
echo Starting Banking Simulator Service on http://localhost:8001...
set PYTHONIOENCODING=utf-8
C:\Users\giteg\anaconda3\python.exe -m uvicorn banking_simulator.app.main:app --host 0.0.0.0 --port 8001

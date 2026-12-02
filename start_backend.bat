@echo off
echo Starting FinMate AI Backend on http://localhost:8000...
set PYTHONIOENCODING=utf-8
C:\Users\giteg\anaconda3\python.exe -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
  
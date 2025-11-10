@echo off
echo Starting BitAI Backend Server with Large File Upload Support
echo ================================================================
echo Max file upload size: 400 MB
echo Server will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo ================================================================
echo.

REM Activate virtual environment if it exists
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
)

REM Start server with uvicorn and increased limits
uvicorn server:app --host 0.0.0.0 --port 8000 --reload --limit-concurrency 1000 --timeout-keep-alive 30

pause
    

#!/bin/bash

echo "Starting BitAI Backend Server with Large File Upload Support"
echo "================================================================"
echo "Max file upload size: 400 MB"
echo "Server will be available at: http://localhost:8000"
echo "API Documentation: http://localhost:8000/docs"
echo "================================================================"
echo ""

# Activate virtual environment if it exists
if [ -d "venv" ]; then
    source venv/bin/activate
fi

# Start server with uvicorn and increased limits
uvicorn server:app --host 0.0.0.0 --port 8000 --reload --limit-concurrency 1000 --timeout-keep-alive 30


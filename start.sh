#!/bin/bash

echo "🚀 Starting BitAI Backend on Render..."
echo "Port: $PORT"
echo "Environment: Production"

# Install dependencies if needed
pip install -r requirements.txt

# Start the server with production settings
uvicorn server:app --host 0.0.0.0 --port $PORT --workers 1 --timeout-keep-alive 30
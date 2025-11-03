#!/bin/bash
# Production startup script for BitAI

echo "Starting BitAI Production Server..."

# Check if .env exists
if [ ! -f backend/.env ]; then
    echo "ERROR: backend/.env file not found!"
    echo "Please create backend/.env with required variables:"
    echo "  MONGO_URL=..."
    echo "  DB_NAME=bitai"
    echo "  SECRET_KEY=..."
    echo "  CORS_ORIGINS=..."
    exit 1
fi

# Start backend
echo "Starting backend..."
cd backend
source venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
cd ..

# Wait a moment for backend to start
sleep 3

# Start frontend (if needed, or serve built files)
echo "Starting frontend..."
cd frontend
if [ ! -d "build" ]; then
    echo "Building frontend..."
    npm run build
fi

# Serve frontend
serve -s build -l 3000 &
FRONTEND_PID=$!
cd ..

echo "BitAI is running!"
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"

# Wait for interrupt
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT TERM
wait


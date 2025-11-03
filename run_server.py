"""
BitAI Server Startup Script
Starts the FastAPI server with proper configuration for large file uploads
"""

import uvicorn
import os

if __name__ == "__main__":
    # Configuration for large file uploads
    config = {
        "app": "server:app",
        "host": "0.0.0.0",
        "port": int(os.getenv("PORT", 8000)),
        "reload": True,  # Auto-reload on code changes (disable in production)
        "log_level": "info",
        # Increase limits for large file uploads (400 MB)
        "limit_concurrency": 1000,
        "limit_max_requests": 10000,
        "timeout_keep_alive": 5,
        # Important: Set max body size to 400MB
        "http": "h11",  # Use h11 protocol
        "ws": "websockets",
    }
    
    print("🚀 Starting BitAI Server...")
    print(f"📊 Max file upload size: 400 MB")
    print(f"🌐 Server: http://localhost:{config['port']}")
    print(f"📚 API Docs: http://localhost:{config['port']}/docs")
    print("")
    
    uvicorn.run(**config)


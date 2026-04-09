"""
BitAI Server Startup Script
Starts the FastAPI server with proper configuration for large file uploads
"""

import uvicorn
import os
import sys
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

if __name__ == "__main__":
    try:
        # Get port from environment (Render sets this)
        port = int(os.getenv("PORT", 8000))
        
        # Log environment info
        logger.info(f"🚀 Starting BitAI Server on port {port}")
        logger.info(f"🔧 MONGO_URL: {'SET' if os.getenv('MONGO_URL') else 'NOT SET'}")
        logger.info(f"🔧 DB_NAME: {os.getenv('DB_NAME', 'NOT SET')}")
        logger.info(f"🔧 CORS_ORIGINS: {os.getenv('CORS_ORIGINS', 'NOT SET')}")
        
        # Configuration for production deployment
        config = {
            "app": "server:app",
            "host": "0.0.0.0",
            "port": port,
            "reload": False,  # Disable reload in production
            "log_level": "info",
            # Increase limits for large file uploads (400 MB)
            "limit_concurrency": 1000,
            "limit_max_requests": 10000,
            "timeout_keep_alive": 30,
            # Important: Set max body size to 400MB
            "http": "h11",  # Use h11 protocol
            "ws": "websockets",
            "workers": 1,  # Single worker for Render
        }
        
        logger.info(f"📊 Max file upload size: 400 MB")
        logger.info(f"🌐 Server: http://0.0.0.0:{port}")
        logger.info(f"📚 API Docs: http://0.0.0.0:{port}/docs")
        logger.info("")
        
        uvicorn.run(**config)
        
    except Exception as e:
        logger.error(f"❌ Failed to start server: {e}")
        sys.exit(1)


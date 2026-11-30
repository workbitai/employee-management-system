"""
BitAI MySQL Database Initializer
Run this script to verify your MySQL connection and automatically create all tables.
Usage:
    python init_db.py
"""

import sys
import logging

# Ensure UTF-8 output on Windows terminal
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

from config.settings import settings
from config.database import init_db, engine, SessionLocal
from utils.security import init_ceo_user
from models import *

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("init_db")

def main():
    print("=" * 60)
    print("BitAI MySQL Database Setup & Verification")
    print("=" * 60)
    print(f"Host:     {settings.MYSQL_HOST}:{settings.MYSQL_PORT}")
    print(f"User:     {settings.MYSQL_USER}")
    print(f"Database: {settings.MYSQL_DATABASE}")
    print("-" * 60)

    try:
        print("1. Checking connection and creating database/tables...")
        init_db()
        
        print("2. Initializing default CEO user...")
        db = SessionLocal()
        try:
            init_ceo_user(db)
        finally:
            db.close()

        print("\nSUCCESS: MySQL database and all tables verified!")
        print("Default credentials: ceo@bitai.com / admin123")
    except Exception as e:
        print(f"\nERROR connecting to MySQL: {e}")
        print("\nPlease ensure:")
        print("  1. MySQL service / XAMPP / Wamp / Docker is running.")
        print("  2. Credentials in .env (MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE) are correct.")

if __name__ == "__main__":
    main()

# import os
# import certifi
# from motor.motor_asyncio import AsyncIOMotorClient

# MONGO_URL = os.environ["MONGO_URL"]             # set in Render
# DB_NAME   = os.environ.get("DB_NAME", "bitai")  # default if env missing

# # Minimal, reliable client for Render + Atlas
# client = AsyncIOMotorClient(
#     MONGO_URL,
#     tlsCAFile=certifi.where(),   # <-- REQUIRED to fix TLS on Render
# )

# db = client[DB_NAME]


import os
import certifi
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load .env relative to this file
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Now this will work
MONGO_URL = os.environ.get("MONGO_URL")
if not MONGO_URL:
    raise RuntimeError("MONGO_URL environment variable is not set!")

DB_NAME = os.environ.get("DB_NAME", "bitai")

# Minimal, reliable client for Render + Atlas
client = AsyncIOMotorClient(
    MONGO_URL,
    tlsCAFile=certifi.where(),   # required for Atlas TLS
)

db = client[DB_NAME]
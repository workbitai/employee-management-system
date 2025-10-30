import os
import certifi
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = os.environ["MONGO_URL"]             # set in Render
DB_NAME   = os.environ.get("DB_NAME", "bitai")  # default if env missing

# Minimal, reliable client for Render + Atlas
client = AsyncIOMotorClient(
    MONGO_URL,
    tlsCAFile=certifi.where(),   # <-- REQUIRED to fix TLS on Render
)

db = client[DB_NAME]

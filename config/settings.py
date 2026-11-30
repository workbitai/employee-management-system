import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file
ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / '.env')

class Settings:
    PROJECT_NAME: str = "BitAI Management System"
    VERSION: str = "2.0.0"

    # MySQL Configuration
    MYSQL_HOST: str = os.getenv("MYSQL_HOST", "localhost")
    MYSQL_PORT: int = int(os.getenv("MYSQL_PORT", 3306))
    MYSQL_USER: str = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD: str = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE: str = os.getenv("MYSQL_DATABASE", "bitai")

    @property
    def DATABASE_URL(self) -> str:
        import urllib.parse
        safe_user = urllib.parse.quote_plus(self.MYSQL_USER)
        safe_pwd = f":{urllib.parse.quote_plus(self.MYSQL_PASSWORD)}" if self.MYSQL_PASSWORD else ""
        return f"mysql+pymysql://{safe_user}{safe_pwd}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}?charset=utf8mb4"

    @property
    def MYSQL_SERVER_URL(self) -> str:
        """URL to connect without selecting a database (for initial db creation)"""
        import urllib.parse
        safe_user = urllib.parse.quote_plus(self.MYSQL_USER)
        safe_pwd = f":{urllib.parse.quote_plus(self.MYSQL_PASSWORD)}" if self.MYSQL_PASSWORD else ""
        return f"mysql+pymysql://{safe_user}{safe_pwd}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/?charset=utf8mb4"

    # JWT Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production-2024")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # CORS
    CORS_ORIGINS: list = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://localhost:3001,https://bitaiinfotech.com,http://bitaiinfotech.com,https://www.bitaiinfotech.com,http://www.bitaiinfotech.com"
        ).split(",")
        if origin.strip()
    ]

    # File uploads
    UPLOAD_DIR: Path = ROOT_DIR / "uploads"
    MAX_UPLOAD_SIZE: int = 400 * 1024 * 1024  # 400 MB

settings = Settings()

# Ensure uploads directory exists
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

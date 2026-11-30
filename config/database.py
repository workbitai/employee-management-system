import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from config.settings import settings

logger = logging.getLogger("bitai.database")

# Create engine with connection pooling
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=3600,
    pool_size=10,
    max_overflow=20,
    echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    """FastAPI dependency to provide a database session per request"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def ensure_database_exists():
    """Ensure that the target MySQL database exists; only attempt creation if unknown"""
    try:
        # First test if direct connection to database succeeds
        with engine.connect() as conn:
            logger.info(f"Connected to database `{settings.MYSQL_DATABASE}` successfully.")
            return
    except Exception as check_err:
        err_str = str(check_err).lower()
        # If database does not exist (error 1049 / unknown database), attempt to create it
        if "1049" in err_str or "unknown database" in err_str:
            try:
                temp_engine = create_engine(settings.MYSQL_SERVER_URL, isolation_level="AUTOCOMMIT")
                with temp_engine.connect() as conn:
                    conn.execute(text(
                        f"CREATE DATABASE IF NOT EXISTS `{settings.MYSQL_DATABASE}` "
                        f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
                    ))
                temp_engine.dispose()
                logger.info(f"Database `{settings.MYSQL_DATABASE}` created successfully.")
            except Exception as create_err:
                logger.warning(f"Could not auto-create database `{settings.MYSQL_DATABASE}`: {create_err}")
        else:
            logger.warning(f"MySQL connection check notice: {check_err}")

def migrate_schema():
    """Ensure missing columns in existing tables are added automatically"""
    migrations = [
        "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS working_hours FLOAT DEFAULT 0.0;",
        "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS sessions JSON NULL;",
        "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS manual_adjustment_reason TEXT NULL;",
        "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS holiday TINYINT(1) DEFAULT 0;",
        "ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS reactions JSON NULL;",
    ]
    try:
        with engine.connect() as conn:
            for sql in migrations:
                try:
                    conn.execute(text(sql))
                except Exception as m_err:
                    logger.debug(f"Migration notice for '{sql}': {m_err}")
            conn.commit()
    except Exception as e:
        logger.warning(f"Schema migration notice: {e}")

def init_db():
    """Initialize database and create all tables registered with Base.metadata"""
    try:
        ensure_database_exists()
        # Import all models before create_all
        import models  # noqa: F401
        Base.metadata.create_all(bind=engine)
        migrate_schema()
        logger.info("All MySQL database tables initialized successfully.")
    except Exception as e:
        logger.error(f"Error during database initialization: {e}")
